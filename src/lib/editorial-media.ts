import { randomUUID } from "node:crypto";
import type { RowDataPacket } from "mysql2";
import { io } from "next/cache";
import type { EditorialImage } from "@/lib/editorial-content";
import { getMysqlPool } from "@/lib/mysql";

const maximumImageBytes = 5 * 1024 * 1024;
const maximumImageDimension = 8_000;
const maximumImagePixels = 40_000_000;

type ImageInfo = { mimeType: string; width: number; height: number };

export class EditorialMediaInputError extends Error {}

function jpegDimensions(bytes: Buffer): ImageInfo | undefined {
  let offset = 2;
  while (offset + 4 < bytes.length) {
    if (bytes[offset] !== 0xff) {
      offset += 1;
      continue;
    }
    while (bytes[offset] === 0xff) offset += 1;
    const marker = bytes[offset];
    offset += 1;
    if (marker === 0xd8 || marker === 0xd9 || (marker >= 0xd0 && marker <= 0xd7)) {
      continue;
    }
    if (offset + 2 > bytes.length) return undefined;
    const segmentLength = bytes.readUInt16BE(offset);
    if (segmentLength < 2 || offset + segmentLength > bytes.length) return undefined;
    if (
      [0xc0, 0xc1, 0xc2, 0xc3, 0xc5, 0xc6, 0xc7, 0xc9, 0xca, 0xcb, 0xcd, 0xce, 0xcf]
        .includes(marker)
    ) {
      return {
        mimeType: "image/jpeg",
        height: bytes.readUInt16BE(offset + 3),
        width: bytes.readUInt16BE(offset + 5),
      };
    }
    offset += segmentLength;
  }
  return undefined;
}

function getImageInfo(bytes: Buffer): ImageInfo | undefined {
  if (
    bytes.length >= 24 &&
    bytes.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))
  ) {
    return {
      mimeType: "image/png",
      width: bytes.readUInt32BE(16),
      height: bytes.readUInt32BE(20),
    };
  }
  if (
    bytes.length >= 12 &&
    bytes.toString("ascii", 0, 4) === "RIFF" &&
    bytes.toString("ascii", 8, 12) === "WEBP"
  ) {
    const chunk = bytes.toString("ascii", 12, 16);
    if (chunk === "VP8X" && bytes.length >= 30) {
      return {
        mimeType: "image/webp",
        width: 1 + bytes.readUIntLE(24, 3),
        height: 1 + bytes.readUIntLE(27, 3),
      };
    }
    if (chunk === "VP8L" && bytes.length >= 25 && bytes[20] === 0x2f) {
      return {
        mimeType: "image/webp",
        width: 1 + bytes[21] + ((bytes[22] & 0x3f) << 8),
        height: 1 + (bytes[22] >> 6) + (bytes[23] << 2) + ((bytes[24] & 0x0f) << 10),
      };
    }
    if (chunk === "VP8 " && bytes.length >= 30 && bytes[23] === 0x9d && bytes[24] === 0x01 && bytes[25] === 0x2a) {
      return {
        mimeType: "image/webp",
        width: bytes.readUInt16LE(26) & 0x3fff,
        height: bytes.readUInt16LE(28) & 0x3fff,
      };
    }
  }
  if (bytes[0] === 0xff && bytes[1] === 0xd8) {
    return jpegDimensions(bytes);
  }
  return undefined;
}

function validateImage(bytes: Buffer, declaredType: string): ImageInfo {
  const info = getImageInfo(bytes);
  if (!info || info.mimeType !== declaredType) {
    throw new EditorialMediaInputError("Upload a valid PNG, JPEG, or WebP image.");
  }
  if (
    info.width < 1 ||
    info.height < 1 ||
    info.width > maximumImageDimension ||
    info.height > maximumImageDimension ||
    info.width * info.height > maximumImagePixels
  ) {
    throw new EditorialMediaInputError("Image dimensions must be at most 8,000 pixels per side and 40 megapixels total.");
  }
  return info;
}

export async function createEditorialMedia(
  file: File,
  altText: string,
  uploadedBy: string,
): Promise<EditorialImage> {
  if (!file.size || file.size > maximumImageBytes) {
    throw new EditorialMediaInputError("Image uploads must be between 1 byte and 5 MB.");
  }
  if (!["image/png", "image/jpeg", "image/webp"].includes(file.type)) {
    throw new EditorialMediaInputError("Upload a PNG, JPEG, or WebP image.");
  }
  const alt = altText.trim();
  if (!alt || alt.length > 500) {
    throw new EditorialMediaInputError("Add descriptive alt text up to 500 characters.");
  }
  const bytes = Buffer.from(await file.arrayBuffer());
  const info = validateImage(bytes, file.type);
  const id = randomUUID();
  const filename = file.name.replace(/[^\w.-]+/g, "-").slice(-180) || "upload";
  await getMysqlPool().execute(
    `INSERT INTO editorial_media
      (id, filename, mime_type, file_size, width, height, alt_text, file_data, uploaded_by)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [id, filename, info.mimeType, bytes.length, info.width, info.height, alt, bytes, uploadedBy],
  );
  return {
    src: `/api/editorial-media/${id}`,
    alt,
    width: info.width,
    height: info.height,
  };
}

export async function listEditorialMedia(): Promise<EditorialImage[]> {
  await io();
  const [rows] = await getMysqlPool().query<Array<RowDataPacket & {
    id: string;
    alt_text: string;
    width: number;
    height: number;
  }>>("SELECT id, alt_text, width, height FROM editorial_media ORDER BY created_at DESC");
  return rows.map((row) => ({
    src: `/api/editorial-media/${row.id}`,
    alt: row.alt_text,
    width: Number(row.width),
    height: Number(row.height),
  }));
}

export async function findEditorialMedia(src: string): Promise<EditorialImage | undefined> {
  const match = /^\/api\/editorial-media\/([0-9a-f-]{36})$/i.exec(src);
  if (!match) {
    return undefined;
  }
  await io();
  const [rows] = await getMysqlPool().execute<Array<RowDataPacket & {
    id: string;
    alt_text: string;
    width: number;
    height: number;
  }>>("SELECT id, alt_text, width, height FROM editorial_media WHERE id = ? LIMIT 1", [match[1]]);
  const row = rows[0];
  return row
    ? {
        src: `/api/editorial-media/${row.id}`,
        alt: row.alt_text,
        width: Number(row.width),
        height: Number(row.height),
      }
    : undefined;
}

export async function readEditorialMedia(id: string) {
  if (!/^[0-9a-f-]{36}$/i.test(id)) {
    return undefined;
  }
  await io();
  const [rows] = await getMysqlPool().execute<Array<RowDataPacket & {
    mime_type: string;
    file_data: Buffer;
    file_size: number;
  }>>(
    "SELECT mime_type, file_data, file_size FROM editorial_media WHERE id = ? LIMIT 1",
    [id],
  );
  return rows[0];
}

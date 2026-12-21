"use client";

import Image from "next/image";
import { useState } from "react";

export function YouTubeVideoPreview({
  videoId,
  title,
}: {
  videoId: string;
  title: string;
}) {
  const [isPlaying, setIsPlaying] = useState(false);

  return (
    <div className="editorial-embedded-video">
      {isPlaying ? (
        <iframe
          src={`https://www.youtube-nocookie.com/embed/${videoId}?autoplay=1&rel=0`}
          title={title}
          loading="lazy"
          referrerPolicy="strict-origin-when-cross-origin"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
          allowFullScreen
        />
      ) : (
        <button
          type="button"
          className="editorial-video-preview-button"
          aria-label={`Play video: ${title}`}
          onClick={() => setIsPlaying(true)}
        >
          <Image
            src={`/images/video-previews/${videoId}.jpg`}
            alt=""
            fill
            loading="lazy"
            sizes="(max-width: 760px) calc(100vw - 32px), (max-width: 1100px) 65vw, 45vw"
          />
          <span className="editorial-video-preview-play" aria-hidden="true" />
        </button>
      )}
    </div>
  );
}

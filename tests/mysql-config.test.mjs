import assert from "node:assert/strict";
import test from "node:test";
import { getMysqlConnectionOptions } from "../scripts/mysql-config.mjs";

const variableNames = [
  "MYSQL_HOST",
  "MYSQL_PORT",
  "MYSQL_DATABASE",
  "MYSQL_USER",
  "MYSQL_PASSWORD",
  "DATABASE_URL",
];

test("resolves separate MySQL fields and legacy URL configuration", () => {
  const previous = new Map(
    variableNames.map((name) => [name, process.env[name]]),
  );
  try {
    for (const name of variableNames) {
      delete process.env[name];
    }

    Object.assign(process.env, {
      MYSQL_HOST: "db.example.test",
      MYSQL_PORT: "3307",
      MYSQL_DATABASE: "clinic",
      MYSQL_USER: "editor",
      MYSQL_PASSWORD: "plain:@/password",
      DATABASE_URL: "mysql://ignored:ignored@127.0.0.1/ignored",
    });
    assert.deepEqual(getMysqlConnectionOptions(), {
      host: "db.example.test",
      port: 3307,
      database: "clinic",
      user: "editor",
      password: "plain:@/password",
      ssl: { rejectUnauthorized: true },
      allowPublicKeyRetrieval: false,
    });

    for (const name of variableNames.slice(0, 4)) {
      delete process.env[name];
    }
    process.env.DATABASE_URL = "mysql://editor:plain%40password@127.0.0.1:3306/clinic";
    assert.deepEqual(getMysqlConnectionOptions(), {
      host: "127.0.0.1",
      port: 3306,
      database: "clinic",
      user: "editor",
      password: "plain@password",
      ssl: undefined,
      allowPublicKeyRetrieval: true,
    });

    process.env.MYSQL_HOST = "db.example.test";
    assert.throws(getMysqlConnectionOptions, /Missing MySQL environment variables/);
  } finally {
    for (const [name, value] of previous) {
      if (value === undefined) {
        delete process.env[name];
      } else {
        process.env[name] = value;
      }
    }
  }
});

import assert from "node:assert/strict";
import { once } from "node:events";
import test from "node:test";
import app from "../src/app.js";
import prisma from "../src/lib/prisma.js";
import generateToken from "../src/utils/generateToken.js";

test("PDF analysis checks file ownership, validates input, and returns localized sections", async (context) => {
  const ownerId = "f4bd100f-e30c-4cf9-863e-460c8505d407";
  const viewerId = "885ff298-a2ce-45a0-a60d-300d94fb053c";
  const file = {
    id: "f0a7d289-f57c-44f8-a2ec-d41775cd7ff8",
    name: "Sample.pdf",
    ownerId,
    mimeType: "application/pdf",
    size: 256n,
    url: "https://res.cloudinary.com/sample/image/upload/v1/example.pdf",
    folderId: null,
    isTrashed: false,
  };
  const schemaFixture = {
    overview: "",
    keyPoints: ["Test key point"],
    sections: [{ heading: "Section", explanation: "Test detail", pages: [1] }],
    glossary: [],
    limitations: [],
  };
  let inputKind = "pdf";
  let providerMode = "completed";
  const providerLanguages = [];
  const originalFetch = globalThis.fetch;
  const originalFindUser = prisma.user.findUnique;
  const originalFindFile = prisma.file.findUnique;
  const originalKey = process.env.GEMINI_API_KEY;
  const originalSecret = process.env.JWT_SECRET;
  process.env.JWT_SECRET = "test-only-pdf-analyzer-session";
  delete process.env.GEMINI_API_KEY;
  context.after(() => {
    prisma.user.findUnique = originalFindUser;
    prisma.file.findUnique = originalFindFile;
    if (originalKey === undefined) delete process.env.GEMINI_API_KEY;
    else process.env.GEMINI_API_KEY = originalKey;
    if (originalSecret === undefined) delete process.env.JWT_SECRET;
    else process.env.JWT_SECRET = originalSecret;
  });

  prisma.user.findUnique = async ({ where }) => ({ id: where.id });
  prisma.file.findUnique = async ({ include }) => ({
    ...file,
    shares: include?.shares?.where.userId === viewerId ? [{ role: "VIEWER" }] : [],
  });
  context.mock.method(globalThis, "fetch", async (resource, options) => {
    const url = new URL(resource);
    if (url.hostname === "res.cloudinary.com") {
      return new Response(inputKind === "pdf" ? "%PDF-1.7\n%%EOF" : "invalid file");
    }
    if (url.hostname !== "generativelanguage.googleapis.com") return originalFetch(resource, options);
    assert.match(url.pathname, /:generateContent$/);
    assert.equal(options.headers["x-goog-api-key"], "test-only-provider-key");
    const request = JSON.parse(options.body);
    assert.equal(request.generationConfig.responseMimeType, "application/json");
    assert.ok(request.generationConfig.responseJsonSchema.required.includes("sections"));
    const [prompt, attachment] = request.contents[0].parts;
    assert.equal(attachment.inlineData.mimeType, "application/pdf");
    assert.match(Buffer.from(attachment.inlineData.data, "base64").toString(), /^%PDF-/);
    providerLanguages.push(prompt.text.includes("Marathi") ? "mr" : "en");
    if (providerMode === "refusal") return Response.json({ promptFeedback: { blockReason: "SAFETY" } });
    const content = {
      text: JSON.stringify({ ...schemaFixture, overview: prompt.text.includes("Marathi") ? "नमुना दस्तऐवजाचा आढावा" : "Example overview" }),
    };
    return Response.json({ candidates: [{ finishReason: "STOP", content: { parts: [content] } }] });
  });

  const server = app.listen(0, "127.0.0.1");
  context.after(() => { server.close(); });
  await once(server, "listening");
  const api = "http://127.0.0.1:" + server.address().port + "/api/files";
  const call = (route, userId, body) => fetch(api + route, {
    method: body ? "POST" : "GET",
    headers: {
      ...(userId ? { Cookie: "accessToken=" + generateToken(userId) } : {}),
      "Content-Type": "application/json",
    },
    ...(body ? { body: JSON.stringify(body) } : {}),
  });
  const analysisRoute = "/" + file.id + "/analysis";

  assert.equal((await call(analysisRoute, null, { language: "en" })).status, 401);
  const disabled = await call("/analysis-options", ownerId);
  assert.equal((await disabled.json()).enabled, false);
  assert.equal((await call(analysisRoute, ownerId, { language: "en" })).status, 503);

  process.env.GEMINI_API_KEY = "test-only-provider-key";
  assert.equal((await call(analysisRoute, viewerId, { language: "en" })).status, 403);
  assert.equal((await call(analysisRoute, ownerId, { language: "no-such-language" })).status, 400);
  file.size = 16n * 1024n * 1024n;
  assert.equal((await call(analysisRoute, ownerId, { language: "mr" })).status, 413);
  file.size = 256n;
  assert.deepEqual(providerLanguages, []);

  for (const language of ["en", "mr"]) {
    const response = await call(analysisRoute, ownerId, { language });
    assert.equal(response.status, 200);
    const result = await response.json();
    assert.equal(result.language, language);
    assert.deepEqual(result.analysis.sections[0].pages, [1]);
    assert.equal(result.analysis.overview, language === "mr" ? "नमुना दस्तऐवजाचा आढावा" : "Example overview");
  }
  assert.deepEqual(providerLanguages, ["en", "mr"]);

  providerMode = "refusal";
  assert.equal((await call(analysisRoute, ownerId, { language: "en" })).status, 422);
  inputKind = "invalid";
  assert.equal((await call(analysisRoute, ownerId, { language: "en" })).status, 415);
  assert.deepEqual(providerLanguages, ["en", "mr", "en"]);
});

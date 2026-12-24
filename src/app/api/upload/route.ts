import { NextResponse } from "next/server";
import { writeFile, mkdir } from "node:fs/promises";
import path from "node:path";
import crypto from "node:crypto";
import { jsonError, requireSession } from "@/lib/server/api-helpers";

const ALLOWED_MIME: Record<string, string> = {
  "image/png": "png",
  "image/jpeg": "jpg",
  "image/webp": "webp",
};

export async function POST(req: Request) {
  const auth = await requireSession();
  if (auth.error) return auth.error;

  try {
    const formData = await req.formData();
    const file = formData.get("file");
    if (!(file instanceof File)) {
      return jsonError("File gambar wajib disertakan", 400);
    }

    const ext = ALLOWED_MIME[file.type];
    if (!ext) {
      return jsonError("Format foto harus JPG, PNG, atau WEBP", 400);
    }

    if (file.size > 5 * 1024 * 1024) {
      return jsonError("Ukuran foto maksimal 5 MB", 400);
    }

    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);

    const uploadDir = path.join(process.cwd(), "public", "uploads");
    await mkdir(uploadDir, { recursive: true });

    const filename = `${crypto.randomUUID()}.${ext}`;
    await writeFile(path.join(uploadDir, filename), buffer);

    return NextResponse.json({ url: `/uploads/${filename}` });
  } catch (error) {
    console.error("Upload error:", error);
    return jsonError("Gagal mengunggah foto", 500);
  }
}

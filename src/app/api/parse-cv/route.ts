import { NextResponse } from "next/server";
import { extractText } from "unpdf";
import mammoth from "mammoth";
import { extractCandidateFacts } from "@/lib/cv-extractor";

const MAX_FILE_BYTES = 5 * 1024 * 1024; // 5 MB stateless in-memory limit

export async function POST(request: Request) {
  try {
    const contentType = request.headers.get("content-type") ?? "";

    let rawText = "";
    let fileName: string | undefined;

    if (contentType.includes("multipart/form-data")) {
      const formData = await request.formData();
      const file = formData.get("file");

      if (!(file instanceof File)) {
        return NextResponse.json(
          { error: "No resume file uploaded. Attach a PDF, DOCX, or TXT file." },
          { status: 400 }
        );
      }

      if (file.size === 0) {
        return NextResponse.json(
          { error: "Uploaded file is empty." },
          { status: 400 }
        );
      }

      if (file.size > MAX_FILE_BYTES) {
        return NextResponse.json(
          { error: "File exceeds the 5 MB limit." },
          { status: 413 }
        );
      }

      fileName = file.name;
      const lowerName = file.name.toLowerCase();
      const arrayBuffer = await file.arrayBuffer();

      if (lowerName.endsWith(".pdf") || file.type === "application/pdf") {
        const extracted = await extractText(new Uint8Array(arrayBuffer), {
          mergePages: true,
        });
        rawText = Array.isArray(extracted.text)
          ? extracted.text.join("\n")
          : extracted.text;
      } else if (
        lowerName.endsWith(".docx") ||
        file.type ===
          "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
      ) {
        const result = await mammoth.extractRawText({
          buffer: Buffer.from(arrayBuffer),
        });
        rawText = result.value;
      } else if (
        lowerName.endsWith(".txt") ||
        lowerName.endsWith(".md") ||
        file.type.startsWith("text/")
      ) {
        rawText = Buffer.from(arrayBuffer).toString("utf-8");
      } else {
        return NextResponse.json(
          {
            error:
              "Unsupported file type. Please upload a PDF (.pdf), Word (.docx), or plain text (.txt / .md) CV.",
          },
          { status: 400 }
        );
      }
    } else {
      const body = await request.json();
      if (typeof body?.rawText !== "string" || body.rawText.trim().length < 25) {
        return NextResponse.json(
          {
            error:
              "Please paste at least a short bio or CV text (25+ characters).",
          },
          { status: 400 }
        );
      }
      rawText = body.rawText;
      fileName =
        typeof body.fileName === "string" ? body.fileName : "Pasted Resume / Bio";
    }

    if (rawText.trim().length < 20) {
      return NextResponse.json(
        {
          error:
            "Could not extract readable text from this file (it may be a scanned image PDF). Try pasting your CV text or uploading a text-based PDF/DOCX.",
        },
        { status: 422 }
      );
    }

    const result = extractCandidateFacts(rawText, fileName);

    return NextResponse.json(
      {
        profile: result.profile,
        stats: result.stats,
        rawText: rawText.slice(0, 15000),
        fileName,
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("[parse-cv] Error:", error);
    return NextResponse.json(
      {
        error:
          "Unable to parse this CV right now. Try uploading a standard PDF/DOCX or pasting your CV text directly.",
      },
      { status: 500 }
    );
  }
}

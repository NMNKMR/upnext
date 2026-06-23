import fs from "fs";
import { Document } from "@langchain/core/documents";
import { getDocument } from "pdfjs-dist/legacy/build/pdf.mjs";
import { RecursiveCharacterTextSplitter } from "@langchain/textsplitters";

const splitter = new RecursiveCharacterTextSplitter({
  chunkSize: 1000,
  chunkOverlap: 200,
});

function buildMetadata(extra: object, base: object) {
  return { ...base, ...extra, ingested_at: Date.now() };
}

async function chunkPDF(
  filePath: string,
  baseMetadata: object,
): Promise<Document[]> {
  const data = new Uint8Array(fs.readFileSync(filePath));
  const pdf = await getDocument({ data, verbosity: 0 }).promise;

  const pages: Document[] = [];
  for (let pageNumber = 1; pageNumber <= pdf.numPages; pageNumber++) {
    const page = await pdf.getPage(pageNumber);
    const textContent = await page.getTextContent();
    const text = textContent.items
      .map((item) => ("str" in item ? item.str : ""))
      .join(" ");
    pages.push(
      new Document({ pageContent: text, metadata: { loc: { pageNumber } } }),
    );
  }

  const docs = await splitter.splitDocuments(pages);

  return docs.map(
    (doc, index) =>
      new Document({
        pageContent: doc.pageContent,
        metadata: buildMetadata(
          {
            page_number: doc.metadata.loc?.pageNumber ?? null,
            chunk_index: index,
          },
          baseMetadata,
        ),
      }),
  );
}

async function chunkText(
  filePath: string,
  baseMetadata: object,
): Promise<Document[]> {
  const content = fs.readFileSync(filePath, "utf-8");

  const docs = await splitter.createDocuments([content]);

  return docs.map(
    (doc, index) =>
      new Document({
        pageContent: doc.pageContent,
        metadata: buildMetadata(
          {
            chunk_index: index,
          },
          baseMetadata,
        ),
      }),
  );
}

export async function chunkFile(
  filePath: string,
  fileType: string,
  baseMetadata: object,
): Promise<Document[]> {
  switch (fileType) {
    case "pdf":
      return chunkPDF(filePath, baseMetadata);
    case "txt":
    case "md":
      return chunkText(filePath, baseMetadata);
    default:
      throw new Error(`Unsupported file type: ${fileType}`);
  }
}

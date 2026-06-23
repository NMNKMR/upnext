import { Router, Request, Response } from "express";
import multer from "multer";
import path from "path";
import { addToQueue } from "../ingest/queue.js";

const router = Router();

const storage = multer.diskStorage({
  destination: (_, __, cb) => {
    cb(null, "uploads/");
  },
  filename: (_, file, cb) => {
    const extension = path.extname(file.originalname);
    const baseName = path
      .basename(file.originalname, extension)
      .replace(/\s+/g, "-");
    const uniqueSuffix = Date.now();
    cb(null, `${baseName}-${uniqueSuffix}${extension}`);
  },
});

const upload = multer({ storage });

router.post("/resume/upload", upload.single("file"), (req: Request, res: Response) => {
  if (!req.file) {
    return res.status(400).json({ error: "file is required" });
  }

  addToQueue("resume-ingest", {
    filePath: req.file.path,
    fileName: req.file.originalname,
    fileType: path.extname(req.file.originalname).replace(".", ""),
  });

  res.status(200).json({ message: "Resume uploaded successfully" });
});

export default router;

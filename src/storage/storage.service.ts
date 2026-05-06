import { Injectable } from '@nestjs/common';
import * as fs from 'fs';
import * as path from 'path';
import { v4 as uuid } from 'uuid';
import * as multer from 'multer';
import { StorageDirectory } from '../common/enums/storage-directory.enum';
import { AuthService } from '../modules/auth/auth.service';

@Injectable()
export class StorageService {
  constructor(private readonly authService: AuthService) { }

  async uploadFile(
    organizationId: string,
    file: Express.Multer.File,
    directory: StorageDirectory,
  ): Promise<{ url: string; fileName: string; folder: string }> {
    const folder = path.join('uploads', directory, organizationId);

    if (!fs.existsSync(folder)) {
      fs.mkdirSync(folder, { recursive: true });
    }

    const fileExtension = path.extname(file.originalname);
    const uniqueFileName = `${uuid()}${fileExtension}`;
    const filePath = path.join(folder, uniqueFileName);

    await fs.promises.writeFile(filePath, file.buffer);

    const publicUrl = `/uploads/${directory}/${organizationId}/${uniqueFileName}`;

    return {
      url: publicUrl,
      fileName: file.originalname,
      folder: folder,
    };
  }

  async deleteFile(fileUrl: string): Promise<void> {
    try {
      const relativePath = fileUrl.startsWith('/')
        ? fileUrl.substring(1)
        : fileUrl;
      const fullPath = path.join(process.cwd(), 'uploads', relativePath);

      if (fs.existsSync(fullPath)) {
        await fs.promises.unlink(fullPath);
      }
    } catch (error) {
      console.error(`Failed to delete file at ${fileUrl}:`, error);
    }
  }

  async deleteFiles(fileUrls: string[]): Promise<void> {
    if (!fileUrls || fileUrls.length === 0) return;

    const deletePromises = fileUrls.map((url) => this.deleteFile(url));
    const results = await Promise.allSettled(deletePromises);

    results.forEach((result, index) => {
      if (result.status === 'rejected') {
        console.error(
          `Failed to delete file ${fileUrls[index]}:`,
          result.reason,
        );
      }
    });
  }
}

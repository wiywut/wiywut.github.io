import { Injectable } from '@angular/core';
import JSZip from 'jszip';
import { saveAs } from 'file-saver';

@Injectable({ providedIn: 'root' })
export class FileProcessorService {

  // สร้าง folder path string helper
  join(...parts: string[]) {
    return parts.filter(p => p !== null && p !== undefined && p !== '').join('/');
  }

  // เปลี่ยนชื่อไฟล์ตามกติกา — คืนกลับเป็น Blob พร้อมชื่อใหม่
  async renameFile(file: File, newName: string): Promise<{blob: Blob, name: string}> {
    const arrayBuffer = await file.arrayBuffer();
    const blob = new Blob([arrayBuffer], { type: file.type });
    return { blob, name: newName + this.extOf(file.name) };
  }

  extOf(filename: string) {
    const i = filename.lastIndexOf('.');
    return i >= 0 ? filename.slice(i) : '';
  }

  // สร้าง ZIP จากแผนผังโฟลเดอร์ (input เป็น map ของ path->File[])
  async createZip(structure: Map<string, {blob: Blob, name: string}[]> , zipName = 'site_upload.zip') {
    const zip = new JSZip();
    for (const [path, files] of structure) {
      const folder = zip.folder(path) || zip;
      for (const f of files) {
        folder.file(f.name, f.blob);
      }
    }
    const content = await zip.generateAsync({ type: 'blob' });
    saveAs(content, zipName);
  }
}

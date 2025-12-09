import { Component } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { FileProcessorService } from '../../../services/file-processor.service';

type TestKey = 'speed' | 'ca' | 'volte' | 'csfb' | 'cellReselection' | 'bestrow' | 'switchInOutdoor' | 'elevator' | 'spillover';

interface FileWithFloor {
  file: File;
  floor?: string;
}

@Component({
  selector: 'app-rename',
  templateUrl: './rename.component.html',
  styleUrls: ['./rename.component.scss']
})
export class RenameComponent {
  form: FormGroup;
  bandsList = ['NR2600 True', 'L1800 True', 'L2100 True', 'L900 True', 'L2300 Dtac', 'L2100 Dtac', 'U2100 Dtac'];
  sectors = Array.from({ length: 20 }, (_, i) => ('S' + String(i + 1).padStart(2, '0')));

  filesMap: Record<TestKey, FileWithFloor[]> = {
    speed: [],
    ca: [],
    volte: [],
    csfb: [],
    cellReselection: [],
    bestrow: [],
    switchInOutdoor: [],
    elevator: [],
    spillover: []
  };

  selectedCount = {
    speed: 0,
    ca: 0,
    volte: 0,
    csfb: 0,
    cellReselection: 0,
    bestrow: 0,
    switchInOutdoor: 0,
    elevator: 0,
    spillover: 0,
  };

  required = {
    speed: 5,
    ca: 5,
    volte: 6,
    csfb: 6,
    cellReselection: 2,
    bestrow: 20,
    switchInOutdoor: 4,
    elevator: 1,
    spillover: 1,
  };

  isLoading = false;
  loadingMessage = 'กำลังรวบรวมไฟล์...';
  loadingProgress = 0;

  constructor(private fb: FormBuilder, private fps: FileProcessorService) {
    this.form = this.fb.group({
      siteName: ['', Validators.required],
      cellName: ['', Validators.required],
      band: ['', Validators.required],
      sector: [this.sectors[0], Validators.required],
    });
  }

  // ============ HELPER METHODS ============

  getFilePreviewUrl(fileObj: FileWithFloor): string {
    return URL.createObjectURL(fileObj.file);
  }

  getFileName(fileObj: FileWithFloor): string {
    return fileObj.file.name;
  }

  getFileSizeKB(fileObj: FileWithFloor): string {
    return (fileObj.file.size / 1024).toFixed(0);
  }

  getTotalFilesCount(): number {
    return Object.values(this.selectedCount).reduce((a, b) => a + b, 0);
  }

  // ============ FILE HANDLING ============

  onFilesSelected(event: Event, key: TestKey) {
    const input = event.target as HTMLInputElement;
    if (!input.files) return;

    const files = Array.from(input.files);
    const currentCount = this.selectedCount[key];
    const requiredCount = this.required[key as keyof typeof this.required];

    if (currentCount + files.length > requiredCount) {
      alert(`⚠️ ไม่สามารถอัพโหลดเกิน ${requiredCount} ไฟล์สำหรับ ${this.getTestTypeName(key)}`);
      return;
    }

    const newFiles: FileWithFloor[] = files.map(file => ({
      file,
      floor: (key === 'bestrow' || key === 'elevator' || key === 'switchInOutdoor')
        ? '' // เริ่มต้นเป็นค่าว่าง ต้องกรอกทีหลัง
        : undefined
    }));

    this.filesMap[key] = [...this.filesMap[key], ...newFiles];
    this.selectedCount[key] = this.filesMap[key].length;
  }

  setFileFloor(key: TestKey, index: number, value: string) {
    if (key === 'bestrow' || key === 'elevator' || key === 'switchInOutdoor') {
      if (this.filesMap[key][index]) {
        this.filesMap[key][index].floor = value || '';
        this.filesMap[key] = [...this.filesMap[key]];
      }
    }
  }

  onFloorChange(key: TestKey, index: number, event: Event) {
    const target = event.target as HTMLInputElement;
    if (target) {
      this.setFileFloor(key, index, target.value);
    }
  }

  moveFileUp(key: TestKey, index: number) {
    if (index > 0) {
      const files = this.filesMap[key];
      [files[index], files[index - 1]] = [files[index - 1], files[index]];
      this.filesMap[key] = [...files];
    }
  }

  moveFileDown(key: TestKey, index: number) {
    if (index < this.filesMap[key].length - 1) {
      const files = this.filesMap[key];
      [files[index], files[index + 1]] = [files[index + 1], files[index]];
      this.filesMap[key] = [...files];
    }
  }

  removeFile(key: TestKey, index: number) {
    this.filesMap[key].splice(index, 1);
    this.selectedCount[key] = this.filesMap[key].length;
    this.filesMap[key] = [...this.filesMap[key]];
  }

  // ============ VALIDATION ============

  get canUpload() {
    return this.form.valid;
  }

  getFileOrderHint(testType: TestKey, index: number): string {
    const hints: Record<TestKey, string[]> = {
      speed: [
        'Parameter - Point 1',
        'Speedtest - Point 1',
        'Parameter - Point 2',
        'Speedtest - Point 2',
        'nPerf - Point 2'
      ],
      ca: [
        'Parameter - Point 1',
        'Speedtest - Point 1',
        'Parameter - Point 2',
        'Speedtest - Point 2',
        'nPerf - Point 2'
      ],
      volte: [
        'MOC Parameter 1',
        'MOC Parameter 2',
        'MOC Parameter 3',
        'MTC Parameter 1',
        'MTC Parameter 2',
        'MTC Parameter 3',
      ],
      csfb: [
        'MOC Parameter 1',
        'MOC Parameter 2',
        'MOC Parameter 3',
        'MTC Parameter 1',
        'MTC Parameter 2',
        'MTC Parameter 3',
      ],
      cellReselection: [
        'Cell Reselection A',
        'Cell Reselection B'
      ],
      bestrow: Array.from({ length: 20 }, (_, i) => `Bestrow FLAT MIMO DL ${i + 1}`),
      switchInOutdoor: Array.from({ length: 4 }, (_, i) => `Switch InOutdoor ${i + 1}`),
      elevator: ['Elevator'],
      spillover: ['Spillover']
    };

    return hints[testType]?.[index] || '';
  }

  getTestTypeName(key: TestKey): string {
    const names: Record<TestKey, string> = {
      speed: 'Speed Test',
      ca: 'CA Test',
      volte: 'VoLTE Test',
      csfb: 'CSFB Test',
      cellReselection: 'Cell Reselection',
      bestrow: 'Bestrow Test',
      switchInOutdoor: 'Switch Test',
      elevator: 'Elevator Test',
      spillover: 'Spillover Test'
    };
    return names[key];
  }

  // ============ MAIN PROCESSING - แก้ไขให้สร้าง ZIP ============

  async prepareAndDownload() {
    if (!this.canUpload) {
      alert('กรุณากรอกข้อมูลให้ครบถ้วน');
      return;
    }

    const site = this.form.value.siteName.trim();
    const cell = this.form.value.cellName.trim();
    const band = this.form.value.band;
    const sector = this.form.value.sector;

    if (!band) {
      alert('กรุณาเลือก Band');
      return;
    }

    // Check for missing floors สำหรับไฟล์ที่ต้องการ floor
    const missingFloors: string[] = [];

    ['bestrow', 'elevator', 'switchInOutdoor'].forEach(key => {
      const files = this.filesMap[key as TestKey];
      files.forEach((fileWithFloor, index) => {
        if (!fileWithFloor.floor || fileWithFloor.floor.trim() === '') {
          missingFloors.push(`${this.getTestTypeName(key as TestKey)} ไฟล์ที่ ${index + 1}: ${fileWithFloor.file.name}`);
        }
      });
    });

    if (missingFloors.length > 0) {
      alert(`กรุณากรอก Floor สำหรับไฟล์ต่อไปนี้:\n\n${missingFloors.join('\n')}`);
      return;
    }

    const fileCount = this.getTotalFilesCount();
    const shouldProceed = confirm(`ยืนยันการสร้าง ZIP?\n\nSite: ${site}\nCell: ${cell}\nBand: ${band}\nSector: ${sector}\n\nจำนวนไฟล์ทั้งหมด: ${fileCount} ไฟล์\n\nไฟล์ทั้งหมดจะถูกจัดเรียงใหม่ตามลำดับที่กำหนด`);

    if (!shouldProceed) {
      return;
    }

    this.isLoading = true;
    this.loadingMessage = 'กำลังรวบรวมไฟล์...';
    this.loadingProgress = 0;

    try {
      // Prepare Map path -> [{blob, name}]
      const structure = new Map<string, { blob: Blob, name: string }[]>();

      // Helper to push file into path
      const pushFile = (path: string, fileObj: { blob: Blob, name: string }) => {
        if (!structure.has(path)) structure.set(path, []);
        structure.get(path)!.push(fileObj);
      };

      // Update progress
      this.loadingProgress = 10;
      this.loadingMessage = 'กำลังเตรียมโครงสร้างโฟลเดอร์...';

      // === SPEED test mapping ===
      if (this.filesMap.speed.length > 0) {
        const baseFolderName = 'Speed test';
        const files = this.filesMap.speed.map(f => f.file);

        if (files.length >= 1) {
          const point1Path = this.fps.join(site, 'CVT log files and CQT test result', band, baseFolderName, sector, 'point1');
          const r1 = await this.fps.renameFile(files[0], `${site}_${cell}_${sector}_STATIONARY_TEST_point1_parameter`);
          pushFile(point1Path, r1);
        }

        if (files.length >= 2) {
          const point1Path = this.fps.join(site, 'CVT log files and CQT test result', band, baseFolderName, sector, 'point1');
          const r2 = await this.fps.renameFile(files[1], `${site}_${cell}_${sector}_STATIONARY_TEST_point1_speedtest`);
          pushFile(point1Path, r2);
        }

        if (files.length >= 3) {
          const point2Path = this.fps.join(site, 'CVT log files and CQT test result', band, baseFolderName, sector, 'point2');
          const r3 = await this.fps.renameFile(files[2], `${site}_${cell}_${sector}_STATIONARY_TEST_point2_parameter`);
          pushFile(point2Path, r3);
        }

        if (files.length >= 4) {
          const point2Path = this.fps.join(site, 'CVT log files and CQT test result', band, baseFolderName, sector, 'point2');
          const r4 = await this.fps.renameFile(files[3], `${site}_${cell}_${sector}_STATIONARY_TEST_point2_speedtest`);
          pushFile(point2Path, r4);
        }

        if (files.length >= 5) {
          const point2Path = this.fps.join(site, 'CVT log files and CQT test result', band, baseFolderName, sector, 'point2');
          const r5 = await this.fps.renameFile(files[4], `${site}_${cell}_${sector}_STATIONARY_TEST_point2_nPerf`);
          pushFile(point2Path, r5);
        }
      }

      this.loadingProgress = 20;
      this.loadingMessage = 'กำลังประมวลผล CA Test...';

      // === CA Test mapping ===
      if (this.filesMap.ca.length > 0) {
        const baseFolderName = 'CA Test';
        const files = this.filesMap.ca.map(f => f.file);

        if (files.length >= 1) {
          const point1Path = this.fps.join(site, 'CVT log files and CQT test result', band, baseFolderName, sector, 'point1');
          const r1 = await this.fps.renameFile(files[0], `${site}_${cell}_${sector}_STATIONARY_TEST_point1_parameter`);
          pushFile(point1Path, r1);
        }

        if (files.length >= 2) {
          const point1Path = this.fps.join(site, 'CVT log files and CQT test result', band, baseFolderName, sector, 'point1');
          const r2 = await this.fps.renameFile(files[1], `${site}_${cell}_${sector}_STATIONARY_TEST_point1_speedtest`);
          pushFile(point1Path, r2);
        }

        if (files.length >= 3) {
          const point2Path = this.fps.join(site, 'CVT log files and CQT test result', band, baseFolderName, sector, 'point2');
          const r3 = await this.fps.renameFile(files[2], `${site}_${cell}_${sector}_STATIONARY_TEST_point2_parameter`);
          pushFile(point2Path, r3);
        }

        if (files.length >= 4) {
          const point2Path = this.fps.join(site, 'CVT log files and CQT test result', band, baseFolderName, sector, 'point2');
          const r4 = await this.fps.renameFile(files[3], `${site}_${cell}_${sector}_STATIONARY_TEST_point2_speedtest`);
          pushFile(point2Path, r4);
        }

        if (files.length >= 5) {
          const point2Path = this.fps.join(site, 'CVT log files and CQT test result', band, baseFolderName, sector, 'point2');
          const r5 = await this.fps.renameFile(files[4], `${site}_${cell}_${sector}_STATIONARY_TEST_point2_nPerf`);
          pushFile(point2Path, r5);
        }
      }

      this.loadingProgress = 30;
      this.loadingMessage = 'กำลังประมวลผล VoLTE Test...';

      // === VoLTE Test mapping ===
      if (this.filesMap.volte.length > 0) {
        const baseFolderName = 'VoLTE Test';
        const files = this.filesMap.volte.map(f => f.file);

        // MOC (ไฟล์ที่ 1-3)
        for (let i = 0; i < Math.min(3, files.length); i++) {
          const mocPath = this.fps.join(site, 'CVT log files and CQT test result', band, baseFolderName, sector, 'MOC');
          const num = i + 1;
          const r = await this.fps.renameFile(files[i], `${site}_${cell}_${sector}_VOLTEMOC_radio_parameter${num}`);
          pushFile(mocPath, r);
        }

        // MTC (ไฟล์ที่ 4-6)
        for (let i = 3; i < Math.min(6, files.length); i++) {
          const mtcPath = this.fps.join(site, 'CVT log files and CQT test result', band, baseFolderName, sector, 'MTC');
          const num = i - 2;
          const r = await this.fps.renameFile(files[i], `${site}_${cell}_${sector}_VOLTEMTC_radio_parameter${num}`);
          pushFile(mtcPath, r);
        }
      }

      this.loadingProgress = 40;
      this.loadingMessage = 'กำลังประมวลผล CSFB Test...';

      // === CSFB Test mapping ===
      if (this.filesMap.csfb.length > 0) {
        const baseFolderName = 'CSFB Test';
        const files = this.filesMap.csfb.map(f => f.file);

        // MOC (ไฟล์ที่ 1-3)
        for (let i = 0; i < Math.min(3, files.length); i++) {
          const mocPath = this.fps.join(site, 'CVT log files and CQT test result', band, baseFolderName, sector, 'MOC');
          const num = i + 1;
          const r = await this.fps.renameFile(files[i], `${site}_${cell}_${sector}_CSFBMOC_radio_parameter${num}`);
          pushFile(mocPath, r);
        }

        // MTC (ไฟล์ที่ 4-6)
        for (let i = 3; i < Math.min(6, files.length); i++) {
          const mtcPath = this.fps.join(site, 'CVT log files and CQT test result', band, baseFolderName, sector, 'MTC');
          const num = i - 2;
          const r = await this.fps.renameFile(files[i], `${site}_${cell}_${sector}_CSFBMTC_radio_parameter${num}`);
          pushFile(mtcPath, r);
        }
      }

      this.loadingProgress = 50;
      this.loadingMessage = 'กำลังประมวลผล Cell Reselection...';

      // === Cell Reselection mapping ===
      if (this.filesMap.cellReselection.length > 0) {
        const baseFolderName = 'Cell Reselection';
        const files = this.filesMap.cellReselection.map(f => f.file);
        const path = this.fps.join(site, 'CVT log files and CQT test result', band, baseFolderName, sector);

        if (files.length >= 1) {
          const r1 = await this.fps.renameFile(files[0], `${site}_${cell}_${sector}_CellReselection_a`);
          pushFile(path, r1);
        }

        if (files.length >= 2) {
          const r2 = await this.fps.renameFile(files[1], `${site}_${cell}_${sector}_CellReselection_b`);
          pushFile(path, r2);
        }
      }

      this.loadingProgress = 60;
      this.loadingMessage = 'กำลังประมวลผล Bestrow Test...';

      // === Bestrow Test mapping ===
      if (this.filesMap.bestrow.length > 0) {
        const baseFolderName = 'Walk Test';
        const bestrowPath = this.fps.join(site, 'CVT log files and CQT test result', band, baseFolderName, 'Bestrow');

        // สร้างตัวเลขตามจำนวนไฟล์ที่มี (เริ่มจาก 1)
        for (let i = 0; i < this.filesMap.bestrow.length; i++) {
          const fileWithFloor = this.filesMap.bestrow[i];
          const fileNumber = i + 1;
          const floor = fileWithFloor.floor || '';
          const r = await this.fps.renameFile(
            fileWithFloor.file,
            `Bestrow_FLAT_${floor}_${site}_MIMO_DL_${fileNumber}`
          );
          pushFile(bestrowPath, r);
        }
      }

      this.loadingProgress = 70;
      this.loadingMessage = 'กำลังประมวลผล Switch Test...';

      // === Switch Test mapping ===
      if (this.filesMap.switchInOutdoor.length > 0) {
        const baseFolderName = 'Walk Test';
        const switchPath = this.fps.join(site, 'CVT log files and CQT test result', band, baseFolderName, 'Switch InOutdoor');

        // สร้างตัวเลขตามจำนวนไฟล์ที่มี (เริ่มจาก 1)
        for (let i = 0; i < this.filesMap.switchInOutdoor.length; i++) {
          const fileWithFloor = this.filesMap.switchInOutdoor[i];
          const fileNumber = i + 1;
          const floor = fileWithFloor.floor || '';
          const r = await this.fps.renameFile(
            fileWithFloor.file,
            `Switch_InOutdoor_${floor}_${fileNumber}`
          );
          pushFile(switchPath, r);
        }
      }

      this.loadingProgress = 80;
      this.loadingMessage = 'กำลังประมวลผล Elevator Test...';

      // === Elevator Test mapping ===
      if (this.filesMap.elevator.length > 0) {
        const baseFolderName = 'Walk Test';
        const elevatorPath = this.fps.join(site, 'CVT log files and CQT test result', band, baseFolderName, 'Elevator');

        // สร้างตัวเลขตามจำนวนไฟล์ที่มี (เริ่มจาก 1)
        for (let i = 0; i < this.filesMap.elevator.length; i++) {
          const fileWithFloor = this.filesMap.elevator[i];
          const fileNumber = i + 1;
          const floor = fileWithFloor.floor || '';
          const r = await this.fps.renameFile(
            fileWithFloor.file,
            `Elevator_${floor}-${floor}_${fileNumber}`
          );
          pushFile(elevatorPath, r);
        }
      }

      this.loadingProgress = 90;
      this.loadingMessage = 'กำลังประมวลผล Spillover Test...';

      // === Spillover Test mapping ===
      if (this.filesMap.spillover.length > 0) {
        const baseFolderName = 'Walk Test';
        const spilloverPath = this.fps.join(site, 'CVT log files and CQT test result', band, baseFolderName, 'Spillover');
        const files = this.filesMap.spillover.map(f => f.file);

        // สร้างตัวเลขตามจำนวนไฟล์ที่มี (เริ่มจาก 1)
        for (let i = 0; i < files.length; i++) {
          const fileNumber = i + 1;
          const r = await this.fps.renameFile(files[i], `Spillover_${site}_${fileNumber}`);
          pushFile(spilloverPath, r);
        }
      }

      // สร้าง empty folders สำหรับ folders หลักๆ
      const floorPlanPath = this.fps.join(site, 'Floor plan');
      const cvtPath = this.fps.join(site, 'CVT log files and CQT test result');
      const designPath = this.fps.join(site, `${site} Site Locate Design`);

      // เพิ่ม empty folders ถ้ายังไม่มี
      if (!structure.has(floorPlanPath)) structure.set(floorPlanPath, []);
      if (!structure.has(cvtPath)) structure.set(cvtPath, []);
      if (!structure.has(designPath)) structure.set(designPath, []);

      // ตรวจสอบว่า structure มีข้อมูลหรือไม่
      if (structure.size === 0) {
        this.isLoading = false;
        alert('ไม่มีไฟล์ที่จะประมวลผล');
        return;
      }

      this.loadingProgress = 95;
      this.loadingMessage = 'กำลังสร้าง ZIP ไฟล์...';

      // Finally create ZIP
      const zipName = `${site}_${cell}_${band.replace(/\s+/g, '_')}_${sector}_upload.zip`;
      await this.fps.createZip(structure, zipName);

      this.loadingProgress = 100;
      this.loadingMessage = 'สร้าง ZIP ไฟล์สำเร็จแล้ว!';

      // แสดงข้อความสำเร็จ และปิด loading หลังจาก 2 วินาที
      setTimeout(() => {
        this.isLoading = false;
        alert('✅ สร้าง ZIP ไฟล์สำเร็จแล้ว! ไฟล์จะถูกดาวน์โหลดอัตโนมัติ');
      }, 2000);

    } catch (error) {
      console.error('Error creating ZIP:', error);
      this.isLoading = false;
      alert('❌ เกิดข้อผิดพลาดในการสร้าง ZIP: ' + (error as Error).message);
    }
  }

  // ============ ADDITIONAL METHODS ============

  addMoreFiles(event: Event, key: TestKey) {
    const input = event.target as HTMLInputElement;
    if (!input.files) return;

    const newFiles = Array.from(input.files);
    const currentCount = this.selectedCount[key];
    const requiredCount = this.required[key as keyof typeof this.required];

    if (currentCount + newFiles.length > requiredCount) {
      alert(`⚠️ ไม่สามารถอัพโหลดเกิน ${requiredCount} ไฟล์สำหรับ ${this.getTestTypeName(key)}`);
      input.value = '';
      return;
    }

    const newFilesWithFloor: FileWithFloor[] = newFiles.map(file => ({
      file,
      floor: (key === 'bestrow' || key === 'elevator' || key === 'switchInOutdoor')
        ? '' // เริ่มต้นเป็นค่าว่าง
        : undefined
    }));

    this.filesMap[key] = [...this.filesMap[key], ...newFilesWithFloor];
    this.selectedCount[key] = this.filesMap[key].length;
    input.value = '';
  }

  previewFileOrder(key: TestKey) {
    const files = this.filesMap[key];
    let message = `ลำดับไฟล์ ${this.getTestTypeName(key)}:\n\n`;

    files.forEach((fileWithFloor, index) => {
      const hint = this.getFileOrderHint(key, index);
      message += `${index + 1}. ${fileWithFloor.file.name.substring(0, 30)}${fileWithFloor.file.name.length > 30 ? '...' : ''}\n`;
      if (fileWithFloor.floor) {
        message += `   Floor: ${fileWithFloor.floor}\n`;
      }
      if (hint) {
        message += `   ➤ ${hint}\n`;
      }
      message += '\n';
    });

    alert(message);
  }

  autoSortFiles(key: TestKey) {
    const files = this.filesMap[key];
    files.sort((a, b) => a.file.name.localeCompare(b.file.name));
    this.filesMap[key] = [...files];
    alert('จัดเรียงไฟล์ตามชื่อเรียบร้อยแล้ว');
  }

  resetFileOrder(key: TestKey) {
    if (confirm('ต้องการลบไฟล์ทั้งหมดและเริ่มใหม่หรือไม่?')) {
      this.filesMap[key] = [];
      this.selectedCount[key] = 0;
    }
  }

  showSummary() {
    let message = '📊 สรุปไฟล์ที่เลือก:\n\n';
    let totalFiles = 0;
    let totalRequired = 0;

    Object.keys(this.filesMap).forEach(k => {
      const key = k as TestKey;
      const requiredCount = this.required[key as keyof typeof this.required];
      const selectedCount = this.selectedCount[key];

      if (selectedCount > 0) {
        message += `${this.getTestTypeName(key)}: ${selectedCount}/${requiredCount} ไฟล์\n`;
        if (selectedCount < requiredCount) {
          message += `   ⚠ เลือกได้อีก ${requiredCount - selectedCount} ไฟล์\n`;
        }

        if (key === 'bestrow' || key === 'elevator' || key === 'switchInOutdoor') {
          const filesWithFloor = this.filesMap[key];
          filesWithFloor.forEach((fileWithFloor, index) => {
            if (fileWithFloor.floor) {
              message += `      ไฟล์ ${index + 1}: Floor ${fileWithFloor.floor}\n`;
            }
          });
        }

        totalFiles += selectedCount;
        totalRequired += requiredCount;
      }
    });

    message += `\n📦 รวมทั้งหมด: ${totalFiles} ไฟล์\n`;
    message += `📝 สามารถเลือกไฟล์ได้ไม่ครบตามจำนวนที่กำหนด\n`;
    message += `❌ ห้ามเลือกเกินจำนวนที่กำหนด\n`;

    alert(message);
  }

  cancelLoading() {
    this.isLoading = false;
  }

  onSubmit() {
    if (this.form.invalid) {
      alert('กรุณากรอกข้อมูลให้ครบถ้วน');
      return;
    }
    console.log('Form submitted:', this.form.value);
  }
}

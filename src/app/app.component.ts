import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { CommonModule } from '@angular/common';
import { ElectronService } from './electron.service';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet, FormsModule, CommonModule],
  templateUrl: './app.component.html',
  styleUrl: './app.component.css'
})
export class AppComponent {
  inputFilePath: string | null = null;
  outputFilePath: string = '';
  
  options = {
    quality: 2, // 1: baja, 2: media, 3: alta
    keepRatio: true,
    resolutionPercent: 100,
    format: 'mp4',
    fps: 30,
    keepFps: true,
    removeAudio: false,
    exactWidth: 1920,
    exactHeight: 1080,
    resizeMode: 'crop' // 'crop' o 'scale'
  };

  ffmpegCmd: string = '';

  // Estado del modal de carga
  isConverting: boolean = false;
  isFinished: boolean = false;
  progress: number = 0;

  constructor(private electronService: ElectronService) {
    this.updateCmd();
  }

  // Ahora usamos el dialogo nativo de electron en vez de un input oculto
  async selectFile() {
    const filePath = await this.electronService.selectInputFile();
    if (filePath) {
      this.inputFilePath = filePath;
      // Generamos un output path sugerido en base a la entrada
      const extensionless = filePath.replace(/\.[^/.]+$/, "");
      this.outputFilePath = extensionless + "_optimizado." + this.options.format;
      this.updateCmd();
    }
  }

  async selectOutputFile() {
    if (this.inputFilePath) {
       const sugerido = this.outputFilePath || this.inputFilePath.replace(/\.[^/.]+$/, "") + "_optimizado." + this.options.format;
       const filePath = await this.electronService.selectOutputFile(sugerido);
       if (filePath) {
         this.outputFilePath = filePath;
         this.updateCmd();
       }
    }
  }

  // Utils para HTML
  getFileName(path: string | null): string {
    if (!path) return '';
    return path.split('/').pop()?.split('\\').pop() || '';
  }

  getFileExtension(path: string | null): string {
    if (!path) return '';
    return path.split('.').pop() || '';
  }

  getFfmpegArgs(): string[] {
    const args: string[] = [];
    
    let crf = 23;
    if (this.options.quality == 1) crf = 30;
    if (this.options.quality == 3) crf = 18;
    
    if (this.options.format === 'mp4') {
        args.push('-c:v', 'libx264', '-crf', crf.toString());
    } else {
        args.push('-c:v', 'libvpx-vp9', '-crf', crf.toString(), '-b:v', '0');
    }

    const filters = [];
    if (this.options.keepRatio) {
       if (this.options.resolutionPercent !== 100 && this.options.resolutionPercent > 0) {
           const scale = this.options.resolutionPercent / 100;
           filters.push(`scale=iw*${scale}:-2`);
       }
    } else {
       const w = this.options.exactWidth;
       const h = this.options.exactHeight;
       if (w > 0 && h > 0) {
           if (this.options.resizeMode === 'crop') {
               filters.push(`scale=${w}:${h}:force_original_aspect_ratio=increase,crop=${w}:${h}`);
           } else {
               filters.push(`scale=${w}:${h}`);
           }
       }
    }

    if (filters.length > 0) {
       args.push('-vf', filters.join(','));
    }

    if (!this.options.keepFps) {
       args.push('-r', this.options.fps.toString());
    }

    if (this.options.removeAudio) {
       args.push('-an');
    }

    return args;
  }

  updateCmd() {
    const input = this.inputFilePath ? `"${this.inputFilePath}"` : '"entrada.mp4"';
    
    if (this.outputFilePath && !this.outputFilePath.endsWith('.' + this.options.format)) {
      this.outputFilePath = this.outputFilePath.replace(/\.[^/.]+$/, "." + this.options.format);
    }
    const output = this.outputFilePath ? `"${this.outputFilePath}"` : `"salida.${this.options.format}"`;
    
    const args = this.getFfmpegArgs();
    this.ffmpegCmd = `ffmpeg -i ${input} ${args.join(' ')} ${output}`;
  }

  async processar() {
    if (!this.inputFilePath || !this.outputFilePath) {
      alert("Por favor selecciona un archivo de entrada.");
      return;
    }

    this.isConverting = true;
    this.isFinished = false;
    this.progress = 0;

    const args = this.getFfmpegArgs();

    // Suscribimos al progreso
    this.electronService.onProgress((percent: number) => {
      this.progress = percent;
    });

    try {
      await this.electronService.startConversion(this.inputFilePath, this.outputFilePath, args);
      this.isConverting = false;
      this.isFinished = true;
    } catch (error) {
      this.isConverting = false;
      alert("Ocurrió un error en la conversión:\n" + error);
    }
  }

  closeModal() {
    this.isConverting = false;
    this.isFinished = false;
  }

  openFile() {
    this.electronService.openFile(this.outputFilePath);
  }
}

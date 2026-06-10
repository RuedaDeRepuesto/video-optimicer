import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet, FormsModule, CommonModule],
  templateUrl: './app.component.html',
  styleUrl: './app.component.css'
})
export class AppComponent {
  inputFile: any | null = null;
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

  constructor() {
    this.updateCmd();
  }

  /**
   * Dispara el input file oculto para seleccionar el archivo de entrada
   */
  triggerInputFile(fileInput: HTMLInputElement) {
    fileInput.click();
  }

  /**
   * Captura el archivo seleccionado y autogenera una ruta de salida
   */
  onInputFileChange(event: Event) {
    const target = event.target as HTMLInputElement;
    if (target.files && target.files.length > 0) {
      this.inputFile = target.files[0];
      const inputPath = this.inputFile.path || this.inputFile.name;
      this.outputFilePath = inputPath.replace(/\.[^/.]+$/, "") + "_optimizado." + this.options.format;
      this.updateCmd();
    }
  }

  /**
   * Por ahora simula la selección del archivo de salida.
   */
  selectOutputFile() {
    if(this.inputFile) {
       this.outputFilePath = this.outputFilePath || "salida." + this.options.format;
       this.updateCmd();
    }
  }

  /**
   * Actualiza el string del comando ffmpeg basado en las opciones
   */
  updateCmd() {
    const input = this.inputFile ? `"${this.inputFile.path || this.inputFile.name}"` : '"entrada.mp4"';
    
    // Si cambia el formato, ajustamos la extension de la salida simulada
    if (this.outputFilePath && !this.outputFilePath.endsWith('.' + this.options.format)) {
      this.outputFilePath = this.outputFilePath.replace(/\.[^/.]+$/, "." + this.options.format);
    }
    const output = this.outputFilePath ? `"${this.outputFilePath}"` : `"salida.${this.options.format}"`;
    
    let cmd = `ffmpeg -i ${input}`;
    
    let crf = 23;
    if (this.options.quality == 1) crf = 30;
    if (this.options.quality == 3) crf = 18;
    
    if (this.options.format === 'mp4') {
        cmd += ` -c:v libx264 -crf ${crf}`;
    } else {
        cmd += ` -c:v libvpx-vp9 -crf ${crf} -b:v 0`;
    }

    const filters = [];
    if (this.options.keepRatio) {
       if (this.options.resolutionPercent !== 100 && this.options.resolutionPercent > 0) {
           const scale = this.options.resolutionPercent / 100;
           // -2 mantiene el aspecto asegurando que la dimension sea par
           filters.push(`scale=iw*${scale}:-2`);
       }
    } else {
       const w = this.options.exactWidth;
       const h = this.options.exactHeight;
       if (w > 0 && h > 0) {
           if (this.options.resizeMode === 'crop') {
               // Escala cubriendo toda el area, luego recorta el centro
               filters.push(`scale=${w}:${h}:force_original_aspect_ratio=increase,crop=${w}:${h}`);
           } else {
               // Escala forzada deformando la imagen
               filters.push(`scale=${w}:${h}`);
           }
       }
    }

    if (filters.length > 0) {
       cmd += ` -vf "${filters.join(',')}"`;
    }

    if (!this.options.keepFps) {
       cmd += ` -r ${this.options.fps}`;
    }

    if (this.options.removeAudio) {
       cmd += ` -an`;
    }

    cmd += ` ${output}`;
    this.ffmpegCmd = cmd;
  }
}

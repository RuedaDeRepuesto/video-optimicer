import { Injectable, NgZone } from '@angular/core';

@Injectable({
  providedIn: 'root'
})
export class ElectronService {
  private ipcRenderer: any;
  private shell: any;

  constructor(private ngZone: NgZone) {
    if (this.isElectron) {
      this.ipcRenderer = (window as any).require('electron').ipcRenderer;
      this.shell = (window as any).require('electron').shell;
    }
  }

  get isElectron(): boolean {
    return !!(window && (window as any).process && (window as any).process.type);
  }

  /**
   * Envía el comando de conversión a Electron usando promesas/async-await
   */
  async startConversion(input: string, output: string, args: string[]): Promise<any> {
    if (this.isElectron) {
      return await this.ipcRenderer.invoke('ffmpeg-start', { input, output, args });
    } else {
      console.warn('Entorno web detectado. Simulando conversión...');
      return new Promise(resolve => setTimeout(() => resolve({ success: true, output }), 3000));
    }
  }

  /**
   * Suscribe a los eventos de progreso de FFMPEG
   */
  onProgress(callback: (percent: number) => void) {
    if (this.isElectron) {
      this.ipcRenderer.removeAllListeners('ffmpeg-progress');
      this.ipcRenderer.on('ffmpeg-progress', (event: any, percent: number) => {
        this.ngZone.run(() => callback(percent));
      });
    } else {
      let p = 0;
      const interval = setInterval(() => {
        p += 15;
        if (p > 100) p = 100;
        this.ngZone.run(() => callback(p));
        if (p >= 100) clearInterval(interval);
      }, 500);
    }
  }

  /**
   * Abre un archivo en el sistema operativo local
   */
  openFile(filePath: string) {
    if (this.isElectron) {
      this.shell.showItemInFolder(filePath);
    }
  }

  /**
   * Abre un dialogo nativo para seleccionar el archivo origen
   */
  async selectInputFile(): Promise<string | null> {
    if (this.isElectron) {
      return await this.ipcRenderer.invoke('select-file');
    }
    return null;
  }

  /**
   * Abre un dialogo nativo para seleccionar el destino
   */
  async selectOutputFile(defaultPath: string): Promise<string | null> {
    if (this.isElectron) {
      return await this.ipcRenderer.invoke('select-save-file', defaultPath);
    }
    return null;
  }
}

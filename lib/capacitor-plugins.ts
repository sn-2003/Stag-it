import { Capacitor } from '@capacitor/core';
import { Camera, CameraResultType, CameraSource } from '@capacitor/camera';
import { Geolocation, Position } from '@capacitor/geolocation';
import { Filesystem, Directory } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';
import { App } from '@capacitor/app';
import { Haptics, ImpactStyle } from '@capacitor/haptics';
import { Network } from '@capacitor/network';
import { StatusBar, Style } from '@capacitor/status-bar';
import { Keyboard } from '@capacitor/keyboard';
import { SplashScreen } from '@capacitor/splash-screen';

export const isNative = Capacitor.isNativePlatform();
export const platform = Capacitor.getPlatform();

export const CapacitorCamera = {
  async takePicture() {
    try {
      const image = await Camera.getPhoto({
        quality: 90,
        allowEditing: true,
        resultType: CameraResultType.Uri,
        source: CameraSource.Camera,
      });
      return image.webPath;
    } catch (error) {
      console.error('Error taking picture:', error);
      throw error;
    }
  },

  async pickImage() {
    try {
      const image = await Camera.getPhoto({
        quality: 90,
        allowEditing: true,
        resultType: CameraResultType.Uri,
        source: CameraSource.Photos,
      });
      return image.webPath;
    } catch (error) {
      console.error('Error picking image:', error);
      throw error;
    }
  },

  async pickMultipleImages() {
    try {
      const result = await Camera.pickImages({
        quality: 90,
      });
      return result.photos.map(photo => photo.webPath);
    } catch (error) {
      console.error('Error picking multiple images:', error);
      throw error;
    }
  }
};

export const CapacitorGeolocation = {
  async getCurrentPosition(): Promise<Position> {
    try {
      const position = await Geolocation.getCurrentPosition({
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 0
      });
      return position;
    } catch (error) {
      console.error('Error getting location:', error);
      throw error;
    }
  },

  async checkPermissions() {
    try {
      const status = await Geolocation.checkPermissions();
      return status;
    } catch (error) {
      console.error('Error checking location permissions:', error);
      throw error;
    }
  },

  async requestPermissions() {
    try {
      const status = await Geolocation.requestPermissions();
      return status;
    } catch (error) {
      console.error('Error requesting location permissions:', error);
      throw error;
    }
  }
};

export const CapacitorFilesystem = {
  async writeFile(fileName: string, data: string, directory: Directory = Directory.Data) {
    try {
      const result = await Filesystem.writeFile({
        path: fileName,
        data: data,
        directory: directory,
      });
      return result.uri;
    } catch (error) {
      console.error('Error writing file:', error);
      throw error;
    }
  },

  async readFile(fileName: string, directory: Directory = Directory.Data) {
    try {
      const result = await Filesystem.readFile({
        path: fileName,
        directory: directory,
      });
      return result.data;
    } catch (error) {
      console.error('Error reading file:', error);
      throw error;
    }
  },

  async deleteFile(fileName: string, directory: Directory = Directory.Data) {
    try {
      await Filesystem.deleteFile({
        path: fileName,
        directory: directory,
      });
    } catch (error) {
      console.error('Error deleting file:', error);
      throw error;
    }
  }
};

export const CapacitorShare = {
  async share(title: string, text: string, url?: string) {
    try {
      await Share.share({
        title,
        text,
        url,
        dialogTitle: 'Share with',
      });
    } catch (error) {
      console.error('Error sharing:', error);
      throw error;
    }
  }
};

export const CapacitorApp = {
  async getInfo() {
    try {
      const info = await App.getInfo();
      return info;
    } catch (error) {
      console.error('Error getting app info:', error);
      throw error;
    }
  },

  addBackButtonListener(callback: () => void) {
    return App.addListener('backButton', callback);
  },

  addAppStateListener(callback: (state: { isActive: boolean }) => void) {
    return App.addListener('appStateChange', callback);
  }
};

export const CapacitorHaptics = {
  async impact(style: ImpactStyle = ImpactStyle.Medium) {
    if (isNative) {
      try {
        await Haptics.impact({ style });
      } catch (error) {
        console.error('Error triggering haptic:', error);
      }
    }
  },

  async vibrate() {
    if (isNative) {
      try {
        await Haptics.vibrate();
      } catch (error) {
        console.error('Error vibrating:', error);
      }
    }
  }
};

export const CapacitorNetwork = {
  async getStatus() {
    try {
      const status = await Network.getStatus();
      return status;
    } catch (error) {
      console.error('Error getting network status:', error);
      throw error;
    }
  },

  addNetworkListener(callback: (status: any) => void) {
    return Network.addListener('networkStatusChange', callback);
  }
};

export const CapacitorStatusBar = {
  async setStyle(style: 'dark' | 'light') {
    if (isNative && platform === 'ios') {
      try {
        await StatusBar.setStyle({ style: style === 'dark' ? Style.Dark : Style.Light });
      } catch (error) {
        console.error('Error setting status bar style:', error);
      }
    }
  },

  async hide() {
    if (isNative) {
      try {
        await StatusBar.hide();
      } catch (error) {
        console.error('Error hiding status bar:', error);
      }
    }
  },

  async show() {
    if (isNative) {
      try {
        await StatusBar.show();
      } catch (error) {
        console.error('Error showing status bar:', error);
      }
    }
  }
};

export const CapacitorKeyboard = {
  async hide() {
    if (isNative) {
      try {
        await Keyboard.hide();
      } catch (error) {
        console.error('Error hiding keyboard:', error);
      }
    }
  },

  addKeyboardListener(callback: (info: { keyboardHeight: number }) => void) {
    if (isNative) {
      return Keyboard.addListener('keyboardWillShow', callback);
    }
    return { remove: () => {} };
  }
};

export const CapacitorSplashScreen = {
  async hide() {
    if (isNative) {
      try {
        await SplashScreen.hide();
      } catch (error) {
        console.error('Error hiding splash screen:', error);
      }
    }
  },

  async show() {
    if (isNative) {
      try {
        await SplashScreen.show();
      } catch (error) {
        console.error('Error showing splash screen:', error);
      }
    }
  }
};

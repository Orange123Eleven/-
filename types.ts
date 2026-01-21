
export enum AppStatus {
  IDLE = 'IDLE',
  PROCESSING_FILES = 'PROCESSING_FILES',
  GENERATING_SCRIPT = 'GENERATING_SCRIPT',
  SYNTHESIZING_AUDIO = 'SYNTHESIZING_AUDIO',
  COMPLETED = 'COMPLETED',
  ERROR = 'ERROR'
}

export type Genre = '情感' | '鬼故事' | '科普' | '社会话题' | '故事会' | '观念输出';
export type Emotion = '开心' | '激动' | '悲伤' | '冷幽默' | '幽默' | '自然' | '悬疑' | '惊悚' | '夸张' | '畅聊';

export interface PodcastScript {
  hostMale: string;
  hostFemale: string;
  dialogue: Array<{
    speaker: 'Male' | 'Female';
    content: string;
    emotion: string;
    action?: string; // e.g. "laughing", "sighing"
  }>;
}

export interface VoiceSample {
  id: string;
  name: string;
  file: File | null;
  status: 'empty' | 'uploading' | 'ready';
}

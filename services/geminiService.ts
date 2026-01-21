
import { GoogleGenAI, Type, Modality } from "@google/genai";
import { PodcastScript, Genre, Emotion } from "../types";

export const extractContentFromDocument = async (file: File): Promise<string> => {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  const reader = new FileReader();
  const base64Promise = new Promise<string>((resolve) => {
    reader.onload = () => {
      const result = reader.result as string;
      resolve(result.split(',')[1]);
    };
    reader.readAsDataURL(file);
  });
  const base64Data = await base64Promise;

  // Supports PDF, Word (.doc/.docx), and WPS. 
  const response = await ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: {
      parts: [
        { inlineData: { data: base64Data, mimeType: file.type || "application/octet-stream" } },
        { text: "作为内容提取专家，请深入分析并提取此文档（PDF/Word/WPS）的核心。保留细节、逻辑、人物语气和所有关键论点。如果内容较长，请进行高质量总结，但保留足以支撑长对谈的素材量。" }
      ]
    }
  });
  return response.text || "";
};

export const generatePodcastScript = async (
  content: string, 
  genre: Genre, 
  emotion: Emotion, 
  intro: string, 
  outro: string
): Promise<PodcastScript> => {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  
  const systemPrompt = `你是一位天才级的中文对谈播客导演，你的目标是制作出“绝对听不出AI味”的节目。
  你需要将素材改编成一段极其自然、甚至是有些“混乱”且充满火花的对谈。

  ### 核心指令（生死红线）：
  1. **写作题材风格 (Genre): 【${genre}】**
     - 无论素材原本是什么，你必须强制使用【${genre}】的叙写方式。
     - 比如素材是“母爱”，如果你选了“鬼故事”，脚本必须写成：阿强在深夜讲一个诡异的关于母亲的怪谈。
  2. **主对谈情绪 (Emotion): 【${emotion}】**
     - 无论脚本内容是什么，两人的语气必须始终保持在【${emotion}】状态。
     - 比如“惊悚”：即使在聊今天吃什么，两人的声音也要颤抖、急促，像在躲避凶手。
  3. **去除AI感（核心技术）**：
     - **拒绝完美句子**：对话必须包含：断句、自我纠正（比如：那是...不对，应该是那个...）、犹豫（呃...那个...）。
     - **强制打断与重叠**：在一节对话结束前，另一个人可以提前介入（用短句如“等下，真的吗？”、“天哪”、“我也有这种感觉”）。
     - **语气助词大爆炸**：大量的“嘛、呢、哈、啧啧、哎、嘿、真的假的、绝了、那个什么”。
     - **口头禅化**：阿强喜欢用“其实吧...”、“说白了”；小雅喜欢用“我天！”、“讲真的”。
  4. **角色设定**：
     - 阿强（男）：沉稳、博学但语气随性，不装。
     - 小雅（女）：感性、反应灵敏、情感外露。
  5. **包装**：
     - 开场融入：${intro}
     - 结尾：${outro}
  `;

  const response = await ai.models.generateContent({
    model: "gemini-3-pro-preview",
    contents: `请将以下内容以【${genre}】的风格重写，并设定全篇为【${emotion}】的情绪状态，制作成一段极其口语化、有打断、有互动的中文播客脚本：\n\n${content}`,
    config: {
      systemInstruction: systemPrompt,
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          hostMale: { type: Type.STRING },
          hostFemale: { type: Type.STRING },
          dialogue: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                speaker: { type: Type.STRING, enum: ["Male", "Female"] },
                content: { type: Type.STRING },
                emotion: { type: Type.STRING },
                action: { type: Type.STRING }
              },
              required: ["speaker", "content", "emotion"]
            }
          }
        },
        required: ["hostMale", "hostFemale", "dialogue"]
      }
    }
  });

  const text = response.text;
  if (!text) throw new Error("无法生成脚本，请调整素材后重试。");
  return JSON.parse(text) as PodcastScript;
};

export const synthesizePodcastAudio = async (
  script: PodcastScript, 
  isolateSpeaker?: 'Male' | 'Female'
): Promise<string> => {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  
  const filteredDialogue = isolateSpeaker 
    ? script.dialogue.filter(d => d.speaker === isolateSpeaker)
    : script.dialogue;

  const dialogueContent = filteredDialogue
    .map(d => `${d.speaker === 'Male' ? '阿强' : '小雅'}: ${d.content}`)
    .join('\n');
  
  const ttsPrompt = `你现在是一个极具表演力的语音合成引擎。你需要合成以下这段播客。
  - 角色：阿强（男，声音厚实，带点生活气息）；小雅（女，清亮，情感丰富）。
  - 要求：
    1. **拒绝死板**：根据文本中的犹豫词（呃、那个）表现出真实的人类停顿。
    2. **连贯性**：让对话听起来像是在同一个房间里，节奏紧凑，该快的时候快（比如激动时），该慢的时候慢。
    3. **克隆感**：尽力模拟一种真实、带有呼吸感的录音效果，而不是单纯的机器人读书。

  内容如下：
  ${dialogueContent}`;

  const response = await ai.models.generateContent({
    model: "gemini-2.5-flash-preview-tts",
    contents: [{ parts: [{ text: ttsPrompt }] }],
    config: {
      responseModalities: [Modality.AUDIO],
      speechConfig: {
        multiSpeakerVoiceConfig: {
          speakerVoiceConfigs: [
            {
              speaker: '阿强',
              voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Kore' } }
            },
            {
              speaker: '小雅',
              voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Puck' } }
            }
          ]
        }
      }
    }
  });

  const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
  if (!base64Audio) throw new Error("语音合成失败");
  
  return base64Audio;
};

<script setup lang="ts">
import { ref, onMounted, computed, watch, nextTick } from 'vue';
import { useRouter } from 'vue-router';
import { useDataStore } from '../stores/dataStore';
import { CheckCircle2, RotateCcw, PenTool, LayoutTemplate, ArrowRight } from 'lucide-vue-next';
// 引入重采样工具
import { Capacitor } from '@capacitor/core';
import { Filesystem, Directory, Encoding } from '@capacitor/filesystem';

// 🌟 核心：跨平台静默保存函数
const saveFileSilent = async (fileName: string, data: string, isImage: boolean = false) => {
  if (Capacitor.isNativePlatform()) {
    try {
      // 1. 先检查并请求存储权限 (第一次弹窗同意后，以后就不会再弹了)
      let perm = await Filesystem.checkPermissions();
      if (perm.publicStorage !== 'granted') {
        perm = await Filesystem.requestPermissions();
      }
      if (perm.publicStorage !== 'granted') {
        return console.error('没有存储权限，无法保存文件');
      }

      // 2. 存入平板的 "文档/PsySketch_Data" 文件夹
      // recursive: true 会自动帮您创建这个文件夹，绝不会报错
      const filePath = `PsySketch_Data/${fileName}`;

      const writeOptions: any = {
        path: filePath,
        data: data,
        directory: Directory.Documents,
        recursive: true
      };

      // 只有非图片文件（如 CSV/JSON）才需要指定 UTF8 编码
      if (!isImage) {
        writeOptions.encoding = Encoding.UTF8;
      }

      await Filesystem.writeFile(writeOptions);
      console.log(`✅ 已静默保存至平板: Documents/${filePath}`);

    } catch (error) {
      console.error('保存到平板失败:', error);
    }
  } else {
    // === 这里保留您原本的 PC 网页端下载逻辑 ===
    // (电脑上依然保持原样，方便您调试)
    const blobData = isImage
      ? Uint8Array.from(atob(data), c => c.charCodeAt(0)) // Base64 转 Blob
      : '\uFEFF' + data; // CSV 加 BOM 头防乱码

    const blob = new Blob([blobData], { type: isImage ? 'image/png' : 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = fileName;
    link.click();
  }
};

const router = useRouter();
const store = useDataStore();
const canvasRef = ref<HTMLCanvasElement | null>(null);
const points = ref<any[]>([]);
let ctx: CanvasRenderingContext2D | null = null;

// --- 任务列表定义 ---
const tasks = [
  // --- 认知与视空间任务 (Cognitive) ---
  { 
    id: 'pentagon', 
    name: '任务 A: 双五边形 (MMSE)', 
    desc: '请临摹上方图形。注意：必须是两个相交的五边形，相交处为四边形。',
    type: 'drawing', 
    guide: 'svg-pentagon'
  },
  { 
    id: 'clock', 
    name: '任务 B: 画钟测试 (CDT)', 
    desc: '请画一个圆形的钟表盘，填入所有数字，并将指针指向 11:10。',
    type: 'drawing',
    guide: 'svg-clock'
  },
  { 
    id: 'house', 
    name: '任务 X: 画房子 (H-T-P)',
    desc: '请临摹上方房子的结构，包含屋顶、门和窗户。',
    type: 'drawing',
    guide: 'svg-house'
  },
  
  // --- 精细运动控制任务 (Fine Motor) ---
  { 
    id: 'spiral', 
    name: '任务 D: 连续螺旋线 (Tremor)', 
    desc: '请从中心开始，由内向外连续画螺旋线，尽量不要抬笔。',
    type: 'drawing',
    guide: 'svg-spiral'
  },
  { 
    id: 'lines', 
    name: '任务 E: 往复直线 (Stability)', 
    desc: '请在两条平行线之间，快速进行左右往复的直线划线运动。',
    type: 'writing',
    guide: 'svg-lines'
  },

  // --- 书写与情绪诱发任务 (Writing & Emotion) ---
  { 
    id: 'copy', 
    name: '任务 C: 英文抄写 (Fluency)', 
    desc: '请用连笔(Cursive)抄写下方句子：\n"The quick brown fox jumps over the lazy dog"',
    type: 'writing',
    guide: 'text-copy'
  },
  { 
    id: 'negative_qa', 
    name: '任务 F: 情绪问答 (Stress Induction)', 
    desc: '回顾最近一次让你感到绝望、焦虑或压力巨大的经历。请在横线上书写当时的具体感受。',
    type: 'writing',
    guide: 'text-qa'
  }
];

const currentTaskIndex = ref(0);
const currentTask = computed(() => tasks[currentTaskIndex.value]);
const progress = computed(() => Math.round(((currentTaskIndex.value + 1) / tasks.length) * 100));

onMounted(() => {
  initCanvas();
  window.addEventListener('resize', initCanvas);
});

watch(currentTaskIndex, () => {
  points.value = [];
  nextTick(() => initCanvas());
});

const initCanvas = () => {
  const canvas = canvasRef.value;
  if (!canvas) return;

  // 设置画布内部尺寸等于显示尺寸，避免拉伸模糊
  canvas.width = canvas.clientWidth;
  canvas.height = canvas.clientHeight;
  
  ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.lineWidth = 2.5;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = '#1e293b'; 
    drawTemplateBase();
  }
};

const drawTemplateBase = () => {
  if (!ctx || !canvasRef.value) return;
  const w = canvasRef.value.width;
  const h = canvasRef.value.height;

  if (currentTask.value?.id === 'clock') {
    ctx.save();
    ctx.beginPath();
    ctx.arc(w / 2, h / 2, 160, 0, 2 * Math.PI);
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 4;
    ctx.stroke();
    ctx.restore();
  }
  
  if (currentTask.value?.id === 'lines') {
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(0, h/2 - 50); ctx.lineTo(w, h/2 - 50);
    ctx.moveTo(0, h/2 + 50); ctx.lineTo(w, h/2 + 50);
    ctx.strokeStyle = '#94a3b8'; 
    ctx.setLineDash([10, 10]);
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();
  }
};

// 获取鼠标在画布内的相对坐标
const getPos = (e: PointerEvent) => {
  const canvas = canvasRef.value!;
  const rect = canvas.getBoundingClientRect(); 
  return {
    x: e.clientX - rect.left, 
    y: e.clientY - rect.top,  
    p: e.pressure
  };
};

const handleDraw = (e: PointerEvent) => {
  // 1. 获取事件列表
  let events: PointerEvent[] = [];
  if (e.getCoalescedEvents) {
    events = e.getCoalescedEvents();
  }
  if (events.length === 0) {
    events = [e];
  }

  events.forEach(rawEvent => {
    // 2. 识别设备类型
    const isPen = rawEvent.pointerType === 'pen';
    const isTouch = rawEvent.pointerType === 'touch'; 
    const isMouse = rawEvent.pointerType === 'mouse'; 
    const isDown = rawEvent.buttons === 1;

    // 3. 核心：计算“有效压力”
    let effectivePressure = 0;

    if (isTouch) {
      effectivePressure = 0.5; 
    } 
    else if (isMouse) {
      effectivePressure = isDown ? 0.5 : 0;
    } 
    else if (isPen) {
      effectivePressure = rawEvent.pressure;
      if (!isDown && effectivePressure < 0.05) effectivePressure = 0;
    }

    // 4. 计算坐标
    const { x, y } = getPos(rawEvent);
    
    // 5. 状态标记
    const status = effectivePressure > 0 ? 'Touch' : 'Hover';

    // 6. 存入数据
    points.value.push({ 
      x, 
      y, 
      p: effectivePressure, 
      t: performance.now(),
      tilt: rawEvent.tiltX || 0,
      status: status,
      device: rawEvent.pointerType 
    });

    // 7. 绘图 (只有接触时才画线)
    if (ctx) {
      if (effectivePressure > 0) {
        ctx.lineTo(x, y);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(x, y);
      } else {
        ctx.moveTo(x, y);
      }
    }
  });
};

const startDraw = (e: PointerEvent) => {
  const { x, y } = getPos(e);
  ctx?.beginPath();
  ctx?.moveTo(x, y);
}

const clearCanvas = () => {
  if (!canvasRef.value || !ctx) return;
  ctx.clearRect(0, 0, canvasRef.value.width, canvasRef.value.height);
  points.value = [];
  drawTemplateBase();
};

const nextTask = async () => {
  if (points.value.length < 5) {
    return alert('请先完成书写/绘图再继续');
  }

  // ===== 1. 保存截图 (.png) =====
  if (canvasRef.value && currentTask.value) {
    const dataURL = canvasRef.value.toDataURL('image/png');
    const base64Data = dataURL.split(',')[1] || '';
    const imgName = `Subject_${store.subjectId}_Task_${currentTask.value.id}.png`;

    await saveFileSilent(imgName, base64Data, true);
  }

  // ===== 2. 直接保存原始数据 (.csv) =====
  if (currentTask.value) {
    try {
      // 🌟 直接使用采集到的原始数据，不再经过 100Hz 过滤
      const rawPoints = points.value;

      // 存入前端 Store
      store.saveDrawing(currentTask.value.id as string, rawPoints);

      // 将当前题目的原始数据转为 CSV 格式并静默保存到平板
      if (rawPoints.length > 0) {
        let csvString = 'SubjectID,TaskName,Timestamp(ms),X,Y,Pressure,Tilt,Status\n';
        rawPoints.forEach(p => {
          csvString += `${store.subjectId},${currentTask.value!.id},${p.t},${p.x},${p.y},${p.p},${p.tilt},${p.status}\n`;
        });

        const csvName = `Subject_${store.subjectId}_Task_${currentTask.value.id}.csv`;
        await saveFileSilent(csvName, csvString, false);
      }

    } catch (e) {
      console.error('保存数据失败:', e);
    }
  }

  // ===== 3. 清空画布 =====
  if (ctx && canvasRef.value) {
    ctx.clearRect(0, 0, canvasRef.value.width, canvasRef.value.height);
  }
  points.value = [];

  // ===== 4. 任务跳转 =====
  if (currentTaskIndex.value < tasks.length - 1) {
    currentTaskIndex.value++;
    nextTick(() => drawTemplateBase());
  } else {
    alert('所有任务已完成！');
    router.push('/');
  }
};

</script>

<template>
  <div class="relative h-full w-full bg-[#f8fafc] overflow-hidden flex flex-col">
    
    <div class="w-full px-6 py-4 flex items-center justify-between z-30 bg-white/90 backdrop-blur border-b border-slate-200 shadow-sm shrink-0">
      <div class="flex items-center gap-4">
        <div class="relative flex items-center justify-center">
          <svg class="w-10 h-10 transform -rotate-90">
            <circle cx="20" cy="20" r="16" stroke="currentColor" stroke-width="4" fill="transparent" class="text-slate-200" />
            <circle cx="20" cy="20" r="16" stroke="currentColor" stroke-width="4" fill="transparent" 
              :stroke-dasharray="100" :stroke-dashoffset="100 - progress" class="text-blue-600 transition-all duration-500" />
          </svg>
          <span class="absolute text-[10px] font-bold text-blue-700">{{ progress }}%</span>
        </div>

        <div>
          <h2 class="text-sm font-bold text-slate-700">{{ currentTask?.name }}</h2>
          <p class="text-xs text-slate-400">ID: {{ store.subjectId }}</p>
        </div>
      </div>

      <div class="flex gap-3">
        <button @click="clearCanvas" class="flex items-center gap-2 px-5 py-2 bg-white border border-slate-200 text-slate-600 rounded-full font-medium shadow-sm hover:text-red-500 hover:bg-slate-50 text-sm">
          <RotateCcw class="w-4 h-4" />
          <span>重写</span>
        </button>

        <button @click="nextTask" class="flex items-center gap-2 px-6 py-2 bg-blue-600 text-white rounded-full font-bold shadow-lg shadow-blue-500/30 hover:bg-blue-700 active:scale-95 transition-transform text-sm">
          <span>{{ currentTaskIndex === tasks.length - 1 ? '完成' : '下一题' }}</span>
          <ArrowRight v-if="currentTaskIndex < tasks.length - 1" class="w-4 h-4" />
          <CheckCircle2 v-else class="w-4 h-4" />
        </button>
      </div>
    </div>

    <div class="flex-1 relative w-full h-full flex overflow-hidden">
      
      <div class="w-[300px] h-full bg-white border-r border-slate-200 p-6 overflow-y-auto shrink-0 z-20 shadow-[4px_0_24px_rgba(0,0,0,0.02)]">
        <div class="flex items-center gap-2 text-slate-400 mb-6">
          <LayoutTemplate class="w-4 h-4" />
          <span class="text-xs font-bold tracking-widest uppercase">TASK GUIDE</span>
        </div>

        <div class="flex flex-col items-center gap-6">
          <div class="p-4 bg-slate-50 rounded-xl border border-slate-100 w-full flex justify-center min-h-[180px] items-center">
            
            <svg v-if="currentTask?.guide === 'svg-pentagon'" width="200" height="130" viewBox="0 0 260 160" class="stroke-slate-800 fill-none stroke-[2.5]">
              <defs><polygon id="p-base" points="0,-45 42.8,-13.9 26.4,36.4 -26.4,36.4 -42.8,-13.9" /></defs>
              <g transform="translate(100, 85) rotate(30)"><use href="#p-base" /></g>
              <g transform="translate(160, 85) rotate(-30)"><use href="#p-base" /></g>
            </svg>

            <svg v-if="currentTask?.guide === 'svg-clock'" width="180" height="180" viewBox="0 0 100 100" class="stroke-slate-800 fill-none stroke-2">
              <circle cx="50" cy="50" r="45" class="stroke-[3]" />
              <circle cx="50" cy="50" r="2" class="fill-slate-800" />
              <line x1="50" y1="50" x2="35" y2="24" class="stroke-[3]" stroke-linecap="round" />
              <line x1="50" y1="50" x2="80" y2="33" class="stroke-[2]" stroke-linecap="round" />
              <path d="M50 5 v5 M95 50 h-5 M50 95 v-5 M5 50 h5" class="stroke-1 text-slate-400" />
            </svg>

            <svg v-if="currentTask?.guide === 'svg-house'" width="160" height="160" viewBox="0 0 100 100" class="stroke-slate-800 fill-none stroke-2">
              <path d="M10,40 L50,10 L90,40" />
              <rect x="20" y="40" width="60" height="50" />
              <rect x="42" y="65" width="16" height="25" />
              <rect x="28" y="50" width="12" height="12" />
              <rect x="60" y="50" width="12" height="12" />
            </svg>

            <svg v-if="currentTask?.guide === 'svg-spiral'" width="160" height="160" viewBox="0 0 100 100" class="stroke-slate-800 fill-none stroke-2">
              <path d="M50,50 m0,0 a1,1 0 0 1 2,0 a2,2 0 0 1 -4,0 a3,3 0 0 1 6,0 a4,4 0 0 1 -8,0 a5,5 0 0 1 10,0 a6,6 0 0 1 -12,0 a7,7 0 0 1 14,0" stroke-linecap="round" />
            </svg>

            <svg v-if="currentTask?.guide === 'svg-lines'" width="180" height="90" viewBox="0 0 200 100" class="stroke-slate-800 fill-none stroke-2">
              <line x1="10" y1="30" x2="190" y2="30" stroke-dasharray="5,5" class="stroke-slate-400" />
              <line x1="10" y1="70" x2="190" y2="70" stroke-dasharray="5,5" class="stroke-slate-400" />
              <path d="M30,50 L170,50 m-10,-5 l10,5 l-10,5 m-120,-5 l-10,5 l10,5" stroke-linecap="round" />
            </svg>

             <div v-if="['text-copy', 'text-qa'].includes(currentTask?.guide || '')" class="text-slate-400">
                <PenTool class="w-16 h-16" />
             </div>
          </div>

          <div class="w-full">
            <h3 class="text-lg font-bold text-slate-800 mb-2">{{ currentTask?.name }}</h3>
            <p class="text-sm text-slate-600 leading-relaxed whitespace-pre-wrap">{{ currentTask?.desc }}</p>
          </div>
        </div>
      </div>

      <div class="flex-1 relative h-full bg-[#f8fafc]">
        <canvas 
          ref="canvasRef" 
          class="block cursor-crosshair touch-none w-full h-full"
          :style="{
            backgroundImage: currentTask?.type === 'writing' 
              ? 'linear-gradient(#cbd5e1 1px, transparent 1px)' 
              : 'radial-gradient(#cbd5e1 1px, transparent 1px)',
            backgroundSize: currentTask?.type === 'writing' 
              ? '100% 40px' 
              : '20px 20px'
          }"
          @pointerdown="startDraw"
          @pointermove="handleDraw"
        ></canvas>
      </div>

    </div>
  </div>
</template>
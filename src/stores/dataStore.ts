import { defineStore } from 'pinia';
import { ref } from 'vue';

export const useDataStore = defineStore('data', () => {
  const subjectId = ref('');
  
  // 存储 DASS-21 得分 (注意：这里存的是已经乘以2后的标准分)
  const dassScores = ref({ D: 0, A: 0, S: 0 });
  
  const drawings = ref<any[]>([]);

  // 保存绘图任务数据
  function saveDrawing(taskId: string, points: any[]) {
    drawings.value.push({
      task: taskId,
      data: points,
      time: Date.now()
    });
  }

  // ============================================
  // ★★★ 新增：DASS 严重程度判定标准 (Lovibond) ★★★
  // ============================================
  function getSeverity(type: 'D'|'A'|'S', score: number): string {
    // 标准参考：DASS-21 Scoring Key (*2 之后)
    if (type === 'D') { // 抑郁 (Depression)
      if (score <= 9) return 'Normal (正常)';
      if (score <= 13) return 'Mild (轻度)';
      if (score <= 20) return 'Moderate (中度)';
      if (score <= 27) return 'Severe (重度)';
      return 'Extremely Severe (极重度)';
    }
    if (type === 'A') { // 焦虑 (Anxiety)
      if (score <= 7) return 'Normal (正常)';
      if (score <= 9) return 'Mild (轻度)';
      if (score <= 14) return 'Moderate (中度)';
      if (score <= 19) return 'Severe (重度)';
      return 'Extremely Severe (极重度)';
    }
    if (type === 'S') { // 压力 (Stress)
      if (score <= 14) return 'Normal (正常)';
      if (score <= 18) return 'Mild (轻度)';
      if (score <= 25) return 'Moderate (中度)';
      if (score <= 33) return 'Severe (重度)';
      return 'Extremely Severe (极重度)';
    }
    return 'Unknown';
  }

  // 动作：导出所有数据 (生成多个 CSV)
 // 动作：导出所有数据
// 动作：导出所有数据 (修正为本地时间版)
 // 动作：导出所有数据 (动态校准版 - 修复时间偏差)
// 动作：导出所有数据 (防 Excel 乱码终极版)
  function exportAllData() {
    if (drawings.value.length === 0) {
      return alert("数据为空，请先完成实验！");
    }

    // 1. 计算时间基准 (当前系统时间 - 相对计时器)
    const timeOffset = Date.now() - performance.now();

    drawings.value.forEach((record, index) => {
      let csvContent = "SubjectID,TaskName,Order,Timestamp(ms),RealTime,X,Y,Pressure,Tilt,Status\n";
      
      record.data.forEach((p: any) => {
        // 计算真实时间
        const realTimestamp = timeOffset + p.t;
        const date = new Date(realTimestamp);

        // 手动拼接时间字符串
        const year = date.getFullYear();
        const month = String(date.getMonth() + 1).padStart(2, '0');
        const day = String(date.getDate()).padStart(2, '0');
        const hours = String(date.getHours()).padStart(2, '0');
        const minutes = String(date.getMinutes()).padStart(2, '0');
        const seconds = String(date.getSeconds()).padStart(2, '0');
        const ms = String(date.getMilliseconds()).padStart(3, '0');

        const localDateString = `${year}-${month}-${day} ${hours}:${minutes}:${seconds}.${ms}`;

        // ★★★ 核心修改：在时间前面加一个制表符 \t ★★★
        // 这会告诉 Excel："我是纯文本，别自作聪明帮我格式化！"
        // 这样您打开 CSV 时，看到的就是完整的 "2026-01-06 18:40:..."
        const row = `${subjectId.value},${record.task},${index + 1},${p.t},"\t${localDateString}",${p.x},${p.y},${p.p},${p.tilt || 0},${p.status || 'down'}`;
        csvContent += row + "\n";
      });

      downloadFile(csvContent, `${subjectId.value}_${index + 1}_${record.task}.csv`);
    });

    exportDassResult();
    
    alert("数据导出完成！已优化 Excel 显示格式。");
  }

  // 辅助：导出 DASS 结果
  function exportDassResult() {
    const d = dassScores.value.D;
    const a = dassScores.value.A;
    const s = dassScores.value.S;

    // 准备表头
    let content = "SubjectID,Scale,Score,Severity\n";
    
    // 填入三行数据
    content += `${subjectId.value},Depression (D),${d},${getSeverity('D', d)}\n`;
    content += `${subjectId.value},Anxiety (A),${a},${getSeverity('A', a)}\n`;
    content += `${subjectId.value},Stress (S),${s},${getSeverity('S', s)}\n`;

    downloadFile(content, `${subjectId.value}_DASS_Analysis.csv`);
  }

  // 辅助：通用下载函数
  function downloadFile(content: string, filename: string) {
    const blob = new Blob(["\uFEFF" + content], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement("a");
    const url = URL.createObjectURL(blob);
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }

  return { subjectId, dassScores, drawings, saveDrawing, exportAllData, getSeverity };
});
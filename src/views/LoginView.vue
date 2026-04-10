<script setup lang="ts">
import { ref } from 'vue';
import { useRouter } from 'vue-router';
import { useDataStore } from '../stores/dataStore';
import { Activity, ArrowRight, User } from 'lucide-vue-next'; // 引入图标

const router = useRouter();
const store = useDataStore();
const inputId = ref('');

const startExperiment = () => {
  if (!inputId.value) return alert('请输入受试者编号！');
  store.subjectId = inputId.value;
  
  // 修改这里：登录后跳转到 dass 页面，而不是 task
  router.push('/dass'); 
};
</script>

<template>
  <div class="h-full w-full flex items-center justify-center bg-gradient-to-br from-slate-50 to-slate-200">
    
    <div class="bg-white/80 backdrop-blur-sm p-10 rounded-2xl shadow-xl w-[480px] border border-white/50">
      
      <div class="flex flex-col items-center mb-10">
        <div class="p-4 bg-blue-50 rounded-full mb-4">
          <Activity class="w-12 h-12 text-blue-600" />
        </div>
        <h1 class="text-3xl font-bold text-slate-800 tracking-tight">PsySketch</h1>
        <p class="text-slate-500 mt-2 text-sm font-medium">多模态手写行为情绪检测系统</p>
      </div>

      <div class="space-y-6">
        <div class="relative">
          <User class="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 w-5 h-5" />
          <input 
            v-model="inputId" 
            type="text" 
            placeholder="请输入受试者编号 (ID)"
            class="w-full pl-12 pr-4 py-4 bg-slate-50 border border-slate-200 rounded-xl text-lg font-medium text-slate-700 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/50 focus:bg-white transition-all"
          />
        </div>

        <button 
          @click="startExperiment" 
          class="group w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold py-4 rounded-xl text-lg shadow-lg shadow-blue-500/30 flex items-center justify-center gap-2 transition-all active:scale-98"
        >
          <span>开始采集</span>
          <ArrowRight class="w-5 h-5 group-hover:translate-x-1 transition-transform" />
        </button>
      </div>

      <div class="mt-8 text-center">
        <p class="text-xs text-slate-400">Copyright © 2026 Lab Project. All Data Encrypted.</p>
      </div>
    </div>
  </div>
</template>
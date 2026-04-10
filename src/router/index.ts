import { createRouter, createWebHistory } from 'vue-router';
import LoginView from '../views/LoginView.vue';
import DassView from '../views/DassView.vue'; // <--- 引入新页面
import TaskView from '../views/TaskView.vue';

const router = createRouter({
  history: createWebHistory(),
  routes: [
    { path: '/', component: LoginView },
    { path: '/dass', component: DassView }, // <--- 注册新路由
    { path: '/task', component: TaskView }
  ]
});

export default router;
import { createRouter, createWebHistory } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import { resolveRouteTransition } from '@/composables/useRouteTransition'
import { useWrappedStore } from '@/stores/wrapped'
import { wrappedYear } from '@/utils/wrapped'

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    {
      path: '/login',
      name: 'login',
      component: () => import('@/views/LoginView.vue'),
      meta: { navDepth: 0 },
    },
    {
      path: '/',
      name: 'home',
      component: () => import('@/views/HomeView.vue'),
      meta: { requiresAuth: true, navDepth: 0 },
    },
    {
      path: '/weight',
      name: 'weight',
      component: () => import('@/views/WeightView.vue'),
      meta: { requiresAuth: true, navDepth: 1 },
    },
    {
      path: '/workout',
      name: 'workout',
      component: () => import('@/views/WorkoutView.vue'),
      meta: { requiresAuth: true, navDepth: 1 },
    },
    {
      path: '/workout/session/:id',
      name: 'workout-session',
      component: () => import('@/views/WorkoutSessionView.vue'),
      meta: { requiresAuth: true, navDepth: 2 },
    },
    {
      path: '/workout/export',
      name: 'workout-export',
      component: () => import('@/views/WorkoutExportView.vue'),
      meta: { requiresAuth: true, navDepth: 2 },
    },
    {
      path: '/workout/history',
      name: 'workout-history',
      component: () => import('@/views/WorkoutHistoryView.vue'),
      meta: { requiresAuth: true, navDepth: 2 },
    },
    {
      path: '/workout/history/:id',
      name: 'workout-detail',
      component: () => import('@/views/WorkoutDetailView.vue'),
      meta: { requiresAuth: true, navDepth: 3 },
    },
    {
      path: '/workout/templates',
      name: 'workout-templates',
      component: () => import('@/views/WorkoutTemplatesView.vue'),
      meta: { requiresAuth: true, navDepth: 2 },
    },
    {
      path: '/workout/templates/:id/edit',
      name: 'template-edit',
      component: () => import('@/views/TemplateEditView.vue'),
      meta: { requiresAuth: true, navDepth: 4 },
    },
    {
      path: '/workout/templates/:id',
      name: 'template-detail',
      component: () => import('@/views/TemplateDetailView.vue'),
      meta: { requiresAuth: true, navDepth: 3 },
    },
    {
      path: '/exercises',
      name: 'exercises',
      component: () => import('@/views/ExercisesView.vue'),
      meta: { requiresAuth: true, navDepth: 1 },
    },
    {
      path: '/exercises/:id/detail',
      name: 'exercise-detail',
      component: () => import('@/views/ExerciseDetailView.vue'),
      meta: { requiresAuth: true, navDepth: 2 },
    },
    {
      path: '/habits',
      name: 'habits',
      component: () => import('@/views/HabitsView.vue'),
      meta: { requiresAuth: true, navDepth: 1 },
    },
    {
      path: '/habits/new',
      name: 'habit-new',
      component: () => import('@/views/HabitFormView.vue'),
      meta: { requiresAuth: true, navDepth: 2 },
    },
    {
      path: '/habits/:id',
      name: 'habit-detail',
      component: () => import('@/views/HabitDetailView.vue'),
      meta: { requiresAuth: true, navDepth: 2 },
    },
    {
      path: '/habits/:id/edit',
      name: 'habit-edit',
      component: () => import('@/views/HabitFormView.vue'),
      meta: { requiresAuth: true, navDepth: 3 },
    },
    {
      path: '/profile',
      name: 'profile',
      component: () => import('@/views/ProfileView.vue'),
      meta: { requiresAuth: true, navDepth: 1 },
    },
    {
      path: '/wrapped',
      name: 'wrapped',
      component: () => import('@/views/WrappedView.vue'),
      meta: { requiresAuth: true, navDepth: 1 },
      // Without a story to show the page doesn't exist, also for a bookmarked link.
      beforeEnter: async () => {
        const wrappedStore = useWrappedStore()
        const now = new Date()
        await wrappedStore.load(wrappedYear(now))
        return wrappedStore.isVisible(now) || { name: 'home' }
      },
    },
  ],
})

router.beforeEach(async (to, from) => {
  const authStore = useAuthStore()

  // Initialize session once on first navigation
  if (authStore.session === null) {
    await authStore.initialize()
  }

  if (to.meta.requiresAuth && !authStore.isAuthenticated) {
    return { name: 'login' }
  }

  if (to.name === 'login' && authStore.isAuthenticated) {
    return { name: 'home' }
  }

  resolveRouteTransition(to, from)
})

export default router

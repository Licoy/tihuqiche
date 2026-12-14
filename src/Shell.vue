<script setup lang="ts">
import { onMounted, onBeforeUnmount, useTemplateRef } from 'vue'
import { ChevronLeft, RotateCw, X } from 'lucide-vue-next'
import { mount, dispose, game } from './controller.ts'
import { ui, t, problem } from './state.ts'
import Start from './ui/Start.vue'
import Explore from './ui/Explore.vue'
import Garage from './ui/Garage.vue'
import Hud from './ui/Hud.vue'
import Session from './ui/Session.vue'

const screen = useTemplateRef('screen')
const retry = () => location.reload()
onMounted(() => mount(screen.value!).catch(problem))
onBeforeUnmount(() => dispose(screen.value!))
</script>
<template>
  <canvas ref="screen" class="world" :aria-label="t('三维骑行场景','3D cycling scene')"></canvas>
  <main v-if="ui.ready" :data-testid="ui.page" :inert="ui.busy || !!ui.error" :class="'page ' + ui.page">
    <Start v-if="ui.page === 'home'" />
    <Hud v-else-if="ui.page === 'hud'" />
    <Session v-else-if="ui.page === 'pause' || ui.page === 'photo' || ui.page === 'results'" />
    <template v-else>
      <section class="drawer" :class="{ centered: ['settings','records'].includes(ui.page) }">
        <header class="drawer-head">
          <button :aria-label="t('返回','Back')" class="icon" @click="game.back"><ChevronLeft /></button>
          <h1>{{ ({ explore:t('探索世界','Explore'), gear:t('我的装备','My gear'), settings:t('设置','Settings'), records:t('骑行记录','Ride history') })[ui.page] }}</h1>
        </header>
        <Explore v-if="ui.page === 'explore'" />
        <Garage v-else />
      </section>
    </template>
    <aside v-if="ui.sharing" class="share glass">
      <input :value="ui.sharing" readonly aria-label="URL" @focus="($event.target as HTMLInputElement).select()">
      <button class="icon" :aria-label="t('关闭','Close')" @click="ui.sharing = ''"><X /></button>
    </aside>
  </main>
  <aside v-if="ui.notice" class="notice glass" role="status">{{ ui.notice }}</aside>
  <section v-if="ui.error" class="veil" role="alert">
    <h2>{{ t('骑行中断', 'Unable to continue') }}</h2>
    <p>{{ ui.error }}</p>
    <button class="primary" @click="retry"><RotateCw />{{ t('重新加载', 'Reload') }}</button>
  </section>
  <section v-else-if="ui.busy" class="veil loading" role="status" :class="{ swap: ui.ready }">
    <img src="/mark.svg" width="64" alt="">
    {{ t('正在载入世界', 'Loading world') }}
    <i></i>
  </section>
</template>

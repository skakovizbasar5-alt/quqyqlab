import type { IconType } from 'react-icons';
import {
  LuBookOpen, LuBot, LuListChecks, LuClipboardList, LuFolderHeart, LuLayoutDashboard, LuNotebookPen,
} from 'react-icons/lu';

export type RouteId = 'dashboard' | 'textbook' | 'lesson' | 'tasks' | 'tests' | 'ai' | 'saved';

export const NAV: { id: RouteId; label: string; short: string; icon: IconType; desc: string }[] = [
  { id: 'dashboard', label: 'Басты бет', short: 'Басты', icon: LuLayoutDashboard, desc: '' },
  { id: 'textbook', label: 'Оқулық навигаторы', short: 'Оқулық', icon: LuBookOpen, desc: '28 параграф, терминдер, анықтамалар, оқулық беттері' },
  { id: 'lesson', label: 'Сабақ құрастырушы', short: 'Сабақ', icon: LuNotebookPen, desc: 'Сабақ жоспарын кезең-кезеңімен жинау және экспорттау' },
  { id: 'tasks', label: 'Оқулық негізінде тапсырма құрастыру', short: 'Тапсырма', icon: LuClipboardList, desc: '12 тапсырма түрі: оқулық мазмұны + Ы. Алтынсарин академиясының әдісі' },
  { id: 'tests', label: 'ҰБТ тест жинағы', short: 'ҰБТ', icon: LuListChecks, desc: '23 тақырып, 345 сұрақ: банк, нұсқалар, экранда тест' },
  { id: 'ai', label: 'AI әдіскер', short: 'AI', icon: LuBot, desc: 'Оқулыққа сүйенетін әдістемелік көмекші' },
  { id: 'saved', label: 'Сақталған материалдар', short: 'Сақталған', icon: LuFolderHeart, desc: 'Барлық жасалған материалдар мен таңдаулылар' },
];

export const ROUTES = NAV.map((n) => n.id);

export function go(id: RouteId) {
  if (location.hash !== '#' + id) location.hash = id;
  document.getElementById('main')?.scrollTo({ top: 0 });
}

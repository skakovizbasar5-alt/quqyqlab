import { Component, ReactNode, useEffect, useState } from 'react';
import Sidebar from './components/Sidebar';
import Header from './components/Header';
import { Toaster } from './components/ui';
import Dashboard from './components/Dashboard';
import TextbookNavigator from './components/TextbookNavigator';
import LessonConstructor from './components/LessonConstructor';
import TaskBuilder from './components/TaskBuilder';
import AIMethodist from './components/AIMethodist';
import SavedMaterials from './components/SavedMaterials';
import TestBank from './components/TestBank';
import { ROUTES, RouteId } from './nav';

const readRoute = (): RouteId => {
  const h = location.hash.replace('#', '') as RouteId;
  return ROUTES.includes(h) ? h : 'dashboard';
};

class ErrorBoundary extends Component<{ children: ReactNode; resetKey: string }, { error: Error | null }> {
  state = { error: null as Error | null };
  static getDerivedStateFromError(error: Error) { return { error }; }
  componentDidUpdate(prev: { resetKey: string }) { if (prev.resetKey !== this.props.resetKey && this.state.error) this.setState({ error: null }); }
  render() {
    if (!this.state.error) return this.props.children;
    return (
      <div className="card mx-auto mt-10 max-w-lg p-6 text-center">
        <h2 className="text-xl font-bold">Бөлімді ашу кезінде қате шықты</h2>
        <p className="mt-2 text-sm text-slate-600">{this.state.error.message}</p>
        <button className="btn-primary mt-4" onClick={() => this.setState({ error: null })}>Қайта көру</button>
      </div>
    );
  }
}

export default function App() {
  const [route, setRoute] = useState<RouteId>(readRoute);
  const [menu, setMenu] = useState(false);
  useEffect(() => {
    const h = () => { setRoute(readRoute()); setMenu(false); document.getElementById('main')?.scrollTo({ top: 0 }); };
    window.addEventListener('hashchange', h);
    return () => window.removeEventListener('hashchange', h);
  }, []);

  const view: Record<RouteId, ReactNode> = {
    dashboard: <Dashboard />,
    textbook: <TextbookNavigator />,
    lesson: <LessonConstructor />,
    tasks: <TaskBuilder />,
    tests: <TestBank />,
    ai: <AIMethodist />,
    saved: <SavedMaterials />,
  };

  return (
    <div className="flex h-full overflow-hidden">
      <Sidebar route={route} open={menu} onClose={() => setMenu(false)} />
      <div className="flex min-w-0 flex-1 flex-col">
        <Header route={route} onMenu={() => setMenu(true)} />
        <main id="main" className="flex-1 overflow-y-auto px-4 py-5 md:px-7 md:py-7">
          <div key={route} className="mx-auto max-w-[1240px] animate-fade-up">
            <ErrorBoundary resetKey={route}>{view[route]}</ErrorBoundary>
          </div>
        </main>
      </div>
      <Toaster />
    </div>
  );
}

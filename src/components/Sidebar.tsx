import { LuScale } from 'react-icons/lu';
import { NAV, RouteId, go } from '../nav';
import { BOOK } from '../data/textbook';
import { AUTHOR } from '../data/author';

export function Logo({ light = true }: { light?: boolean }) {
  return (
    <div className="flex items-center gap-2.5">
      <div className="grid h-10 w-10 place-items-center rounded-xl bg-gradient-to-br from-gold-400 to-gold-600 text-navy-950 shadow-inner">
        <LuScale className="text-[22px]" />
      </div>
      <div className="leading-none">
        <div className={`font-serif text-[17px] font-bold tracking-wide ${light ? 'text-white' : 'text-navy-900'}`}>Quqyq.AI</div>
        <div className="mt-1 text-[10.5px] font-semibold tracking-[0.2em] text-gold-400">МҰҒАЛІМГЕ</div>
      </div>
    </div>
  );
}

export default function Sidebar({ route, open, onClose }: { route: RouteId; open: boolean; onClose: () => void }) {
  return (
    <>
      {open && <div className="fixed inset-0 z-30 bg-navy-950/50 lg:hidden" onClick={onClose} />}
      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-[268px] flex-col bg-navy-900 text-navy-100 transition-transform lg:static lg:translate-x-0 ${open ? 'translate-x-0' : '-translate-x-full'}`}
        aria-label="Негізгі мәзір"
      >
        <div className="border-b border-white/10 px-5 py-5">
          <button onClick={() => { go('dashboard'); onClose(); }} aria-label="Басты бет"><Logo /></button>
        </div>
        <nav className="flex-1 overflow-y-auto px-3 py-4">
          <ul className="space-y-1">
            {NAV.map((n) => {
              const active = n.id === route;
              const Icon = n.icon;
              return (
                <li key={n.id}>
                  <a
                    href={'#' + n.id}
                    onClick={onClose}
                    className={`group flex min-h-[44px] items-center gap-3 rounded-xl px-3 text-[14px] font-medium transition ${active ? 'bg-white text-navy-900 shadow' : 'text-navy-100/85 hover:bg-white/10 hover:text-white'}`}
                    aria-current={active ? 'page' : undefined}
                  >
                    <Icon className={`text-lg ${active ? 'text-gold-600' : 'text-gold-400/80 group-hover:text-gold-400'}`} />
                    {n.label}
                  </a>
                </li>
              );
            })}
          </ul>
        </nav>
        <div className="m-3 rounded-xl border border-gold-500/30 bg-white/5 p-3 text-xs leading-relaxed text-navy-100/80">
          <div className="font-semibold text-gold-400">Авторы</div>
          <div className="text-white">{AUTHOR.name}</div>
          <div>{AUTHOR.school}, {AUTHOR.role}</div>
          <div className="mt-2 font-semibold text-gold-400">Негізгі оқулық</div>
          {BOOK.authors}. «{BOOK.title}», {BOOK.grade}-сынып. {BOOK.publisher}.
        </div>
      </aside>
    </>
  );
}

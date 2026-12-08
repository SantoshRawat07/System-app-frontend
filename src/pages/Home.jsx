import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import Hero from '../sections/Hero';
import About from '../sections/About';
import Services from '../sections/Services';
import Values from '../sections/Values';
import Members from '../sections/Members';
import Contact from '../sections/Contact';
import PromoPoster from '../components/PromoPoster';

export default function Home() {
  const { hash } = useLocation();
  // Support deep links like /#contact coming from other pages.
  useEffect(() => {
    if (!hash) return;
    const t = setTimeout(() => document.getElementById(hash.slice(1))?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 120);
    return () => clearTimeout(t);
  }, [hash]);
  return (<><Hero /><About /><Services /><Values /><Members /><Contact /><PromoPoster /></>);
}

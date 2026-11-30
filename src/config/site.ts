import type { Block } from './blocks';
import data from './site.json';

type Section = 'home' | 'about' | 'works' | 'journal' | 'cv';
type Subpage = Exclude<Section, 'home'>;
interface Milestone { title: string; date: string }
interface PortfolioSite {
  name: string;
  role: string;
  description: string;
  navigation: { id?: Section; page?: string; label: string; english: string; description?: string }[];
  home: { type: Subpage; title: string; label: string; visible: boolean }[];
  homeBlocks?: Block[];
  categories: string[];
  profile: {
    sections: { title: string; text: string }[];
    interests: string[];
    milestones: Milestone[];
    links: { label: string; url: string }[];
  };
  cv: { sections: { title: string; entries: { name: string; date: string; description?: string }[] }[]; pdf: string };
}

export default data as PortfolioSite;

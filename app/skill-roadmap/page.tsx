import type { Metadata } from 'next';
import SkillRoadmap from './roadmap';

export const metadata: Metadata = { title: 'Skill roadmap | EuroCareer Navigator' };

export default function SkillRoadmapPage() {
  return (
    <main>
      <h1>Skill roadmap</h1>
      <p>Turn a skill you want to strengthen into a concrete practice task. Your roadmap is saved in this browser.</p>
      <SkillRoadmap />
    </main>
  );
}

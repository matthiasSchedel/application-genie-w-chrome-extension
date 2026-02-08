// Quick script to render both templates with mock data and save PDFs
// Run with: npx tsx --tsconfig tsconfig.json test-templates.mts
import { renderCvPdf } from './src/lib/pdf/render-cv';
import { writeFileSync } from 'fs';

const mockData = {
  matchScore: 78,
  targetRoleTitle: 'Senior Full-Stack Web Analytics Engineer',
  summary:
    'Technical leader with extensive experience in architecting scalable AdTech platforms and full-stack development using Node.js and TypeScript. Proven ability to lead cross-functional teams and deliver high-performance solutions that enhance business outcomes. Skilled in communication and collaboration with engineering and product teams.',
  skills: [
    'TypeScript',
    'Node.js',
    'Microservices Architecture',
    'Python',
    'Web Tracking Technologies',
    'Real-Time Data Systems',
    'Cross-Functional Team Leadership',
    'Frontend Development',
  ],
  skillCategories: [
    {
      category: 'Programming & Architecture',
      skills: ['TypeScript', 'Node.js', 'Microservices Architecture', 'Python'],
    },
    {
      category: 'Data Systems & Processing',
      skills: ['Web Tracking Technologies', 'Real-Time Data Systems'],
    },
    {
      category: 'Leadership & Communication',
      skills: [
        'Cross-Functional Team Leadership',
        'Communication with Engineering Teams and Product Managers',
      ],
    },
    {
      category: 'Frontend Development',
      skills: ['Frontend Development'],
    },
  ],
  experience: [
    {
      company: 'Mable AI',
      title: 'Co-Founder & CTO',
      dates: 'Oct 2021 - Present',
      bullets: [
        'Led the development of a Retail Media-style AdTech platform, architecting scalable Node.js/TypeScript microservices.',
        'Implemented real-time ad delivery and performance analytics, optimizing data systems to reduce event latency significantly.',
        'Designed targeting and attribution models that improved customer ROAS by ~25%.',
        'Collaborated with Product Managers to align technical solutions with business goals.',
        'Mentored engineering teams on best practices and scalable architecture patterns.',
      ],
    },
    {
      company: 'NJ Innovationsberatung',
      title: 'Partner & Innovation Consultant',
      dates: 'Oct 2020 - Dec 2022',
      bullets: [
        'Architected custom AdTech measurement and tracking infrastructure for enterprise clients.',
        'Served as a technical bridge between business stakeholders and analytics teams, translating requirements into scalable solutions.',
      ],
    },
  ],
  projects: [
    {
      name: 'AdTech Measurement and Tracking Infrastructure',
      bullets: [
        'Developed a robust tracking system for enterprise clients, enhancing data accuracy and reporting capabilities.',
      ],
    },
  ],
  education: [
    {
      name: 'Technical University of Munich',
      details: 'Bachelor of Science in Computer Science',
    },
  ],
  notesForUser: [
    'Consider adding specific metrics from frontend development projects.',
    'Strong match on analytics and data engineering.',
  ],
  contactInfo: {
    fullName: 'Matthias Schedel',
    phone: '+49 176 57914661',
    location: '67435 Neustadt',
    email: 'matze.schedel@gmail.com',
    links: [{ label: 'LinkedIn', url: 'https://linkedin.com/in/matthiasschedel' }],
  },
  templateUsed: 'DEFAULT_MODERN',
};

async function main() {
  console.log('Rendering DEFAULT_MODERN...');
  const buf1 = await renderCvPdf(mockData, 'DEFAULT_MODERN');
  writeFileSync('/tmp/cv-default-modern.pdf', buf1);
  console.log('Saved /tmp/cv-default-modern.pdf');

  console.log('Rendering COMPACT_PRO...');
  const buf2 = await renderCvPdf(mockData, 'COMPACT_PRO');
  writeFileSync('/tmp/cv-compact-pro.pdf', buf2);
  console.log('Saved /tmp/cv-compact-pro.pdf');

  console.log('Done!');
}

main().catch(console.error);

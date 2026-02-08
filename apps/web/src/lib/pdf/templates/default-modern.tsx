import React from 'react';
import {
  Document,
  Page,
  Text,
  View,
  StyleSheet,
  Link,
} from '@react-pdf/renderer';
import type { TemplateProps } from './types';

const ACCENT = '#4F46E5';
const ACCENT_LIGHT = '#EEF2FF';
const TEXT_PRIMARY = '#1F2937';
const TEXT_SECONDARY = '#4B5563';
const TEXT_MUTED = '#6B7280';
const BORDER_LIGHT = '#E5E7EB';

const s = StyleSheet.create({
  page: {
    padding: 40,
    paddingBottom: 36,
    fontSize: 9.5,
    fontFamily: 'Helvetica',
    lineHeight: 1.4,
    color: TEXT_PRIMARY,
  },

  /* ─── Header ─── */
  header: {
    marginBottom: 16,
  },
  nameBlock: {
    marginBottom: 4,
  },
  name: {
    fontSize: 22,
    fontFamily: 'Helvetica-Bold',
    color: TEXT_PRIMARY,
    marginBottom: 2,
  },
  roleTitle: {
    fontSize: 11,
    color: ACCENT,
    fontFamily: 'Helvetica-Bold',
  },
  contactRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginTop: 6,
    marginBottom: 8,
  },
  contactItem: {
    fontSize: 8.5,
    color: TEXT_MUTED,
    marginRight: 14,
  },
  contactLinkWrap: {
    marginRight: 14,
  },
  contactLink: {
    fontSize: 8.5,
    color: ACCENT,
    textDecoration: 'none',
  },
  accentLine: {
    height: 2,
    backgroundColor: ACCENT,
    marginBottom: 8,
  },
  summary: {
    fontSize: 9.5,
    color: TEXT_SECONDARY,
    lineHeight: 1.5,
  },

  /* ─── Sections ─── */
  section: {
    marginTop: 14,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 6,
  },
  sectionAccentBar: {
    width: 3,
    height: 12,
    backgroundColor: ACCENT,
    marginRight: 8,
  },
  sectionTitle: {
    fontSize: 11,
    fontFamily: 'Helvetica-Bold',
    color: TEXT_PRIMARY,
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  sectionLine: {
    flex: 1,
    height: 0.5,
    backgroundColor: BORDER_LIGHT,
    marginLeft: 10,
  },

  /* ─── Skills ─── */
  skillsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginTop: 2,
  },
  skill: {
    backgroundColor: ACCENT_LIGHT,
    color: ACCENT,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 3,
    fontSize: 8.5,
    fontFamily: 'Helvetica-Bold',
    marginRight: 5,
    marginBottom: 5,
  },
  skillCategoryTitle: {
    fontSize: 9,
    fontFamily: 'Helvetica-Bold',
    color: TEXT_SECONDARY,
    marginTop: 6,
    marginBottom: 4,
  },

  /* ─── Experience ─── */
  expItem: {
    marginBottom: 10,
  },
  expHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 2,
  },
  expLeft: {
    flexShrink: 1,
    paddingRight: 12,
  },
  expCompany: {
    fontFamily: 'Helvetica-Bold',
    fontSize: 10,
    color: TEXT_PRIMARY,
  },
  expTitle: {
    fontFamily: 'Helvetica-Oblique',
    fontSize: 9.5,
    color: TEXT_SECONDARY,
  },
  expDates: {
    fontSize: 8.5,
    color: TEXT_MUTED,
    flexShrink: 0,
  },
  bullet: {
    flexDirection: 'row',
    marginLeft: 8,
    marginBottom: 2,
    paddingRight: 8,
  },
  bulletDot: {
    width: 10,
    fontSize: 9,
    color: ACCENT,
  },
  bulletText: {
    flex: 1,
    fontSize: 9,
    color: TEXT_SECONDARY,
    lineHeight: 1.4,
  },

  /* ─── Projects ─── */
  projectItem: {
    marginBottom: 6,
  },
  projectName: {
    fontFamily: 'Helvetica-Bold',
    fontSize: 10,
    color: TEXT_PRIMARY,
    marginBottom: 2,
  },

  /* ─── Education ─── */
  eduItem: {
    marginBottom: 4,
  },
  eduName: {
    fontFamily: 'Helvetica-Bold',
    fontSize: 10,
    color: TEXT_PRIMARY,
  },
  eduDetails: {
    fontSize: 9,
    color: TEXT_MUTED,
  },
});

export function DefaultModernDocument({ data, profile }: TemplateProps) {
  const contactInfo = data.contactInfo;
  const displayName =
    contactInfo?.fullName || profile?.full_name || data.targetRoleTitle;
  const phone = contactInfo?.phone || profile?.phone;
  const location = contactInfo?.location || profile?.location;
  const links = contactInfo?.links || profile?.links || [];
  const email = contactInfo?.email;

  const hasContactInfo = !!(email || phone || location || links.length > 0);

  return (
    <Document>
      <Page size="A4" style={s.page}>
        {/* ─── Header ─── */}
        <View style={s.header}>
          <View style={s.nameBlock}>
            <Text style={s.name}>{displayName}</Text>
            {displayName !== data.targetRoleTitle && (
              <Text style={s.roleTitle}>{data.targetRoleTitle}</Text>
            )}
          </View>

          {hasContactInfo && (
            <View style={s.contactRow}>
              {location && (
                <Text style={s.contactItem}>{location}</Text>
              )}
              {email && (
                <Text style={s.contactItem}>{email}</Text>
              )}
              {phone && (
                <Text style={s.contactItem}>{phone}</Text>
              )}
              {links.map((link, i) => (
                <View key={i} style={s.contactLinkWrap}>
                  <Link src={link.url} style={s.contactLink}>
                    {link.label}
                  </Link>
                </View>
              ))}
            </View>
          )}

          <View style={s.accentLine} />
          <Text style={s.summary}>{data.summary}</Text>
        </View>

        {/* ─── Skills ─── */}
        {(data.skillCategories && data.skillCategories.length > 0) ? (
          <View style={s.section}>
            <SectionHeader title="Core Expertise" />
            {data.skillCategories.map((cat, i) => (
              <View key={i}>
                <Text style={s.skillCategoryTitle}>{cat.category}</Text>
                <View style={s.skillsRow}>
                  {cat.skills.map((skill, j) => (
                    <Text key={j} style={s.skill}>{skill}</Text>
                  ))}
                </View>
              </View>
            ))}
          </View>
        ) : data.skills.length > 0 ? (
          <View style={s.section}>
            <SectionHeader title="Core Expertise" />
            <View style={s.skillsRow}>
              {data.skills.map((skill, i) => (
                <Text key={i} style={s.skill}>{skill}</Text>
              ))}
            </View>
          </View>
        ) : null}

        {/* ─── Experience ─── */}
        {data.experience.length > 0 && (
          <View style={s.section}>
            <SectionHeader title="Experience" />
            {data.experience.map((exp, i) => (
              <View key={i} style={s.expItem}>
                <View style={s.expHeaderRow}>
                  <View style={s.expLeft}>
                    <Text style={s.expCompany}>{exp.company}</Text>
                    <Text style={s.expTitle}>{exp.title}</Text>
                  </View>
                  <Text style={s.expDates}>{exp.dates}</Text>
                </View>
                {exp.bullets.map((bullet, j) => (
                  <View key={j} style={s.bullet}>
                    <Text style={s.bulletDot}>-</Text>
                    <Text style={s.bulletText}>{bullet}</Text>
                  </View>
                ))}
              </View>
            ))}
          </View>
        )}

        {/* ─── Projects ─── */}
        {data.projects.length > 0 && (
          <View style={s.section}>
            <SectionHeader title="Projects" />
            {data.projects.map((project, i) => (
              <View key={i} style={s.projectItem}>
                <Text style={s.projectName}>{project.name}</Text>
                {project.bullets.map((bullet, j) => (
                  <View key={j} style={s.bullet}>
                    <Text style={s.bulletDot}>-</Text>
                    <Text style={s.bulletText}>{bullet}</Text>
                  </View>
                ))}
              </View>
            ))}
          </View>
        )}

        {/* ─── Education ─── */}
        {data.education.length > 0 && (
          <View style={s.section}>
            <SectionHeader title="Education" />
            {data.education.map((edu, i) => (
              <View key={i} style={s.eduItem}>
                <Text style={s.eduName}>{edu.name}</Text>
                <Text style={s.eduDetails}>{edu.details}</Text>
              </View>
            ))}
          </View>
        )}
      </Page>
    </Document>
  );
}

function SectionHeader({ title }: { title: string }) {
  return (
    <View style={s.sectionHeaderRow}>
      <View style={s.sectionAccentBar} />
      <Text style={s.sectionTitle}>{title}</Text>
      <View style={s.sectionLine} />
    </View>
  );
}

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

const TEXT_PRIMARY = '#111827';
const TEXT_SECONDARY = '#374151';
const TEXT_MUTED = '#6B7280';
const BORDER = '#D1D5DB';
const BORDER_DARK = '#374151';

const s = StyleSheet.create({
  page: {
    paddingTop: 30,
    paddingBottom: 28,
    paddingHorizontal: 32,
    fontSize: 8.5,
    fontFamily: 'Helvetica',
    lineHeight: 1.35,
    color: TEXT_PRIMARY,
  },

  /* ─── Header ─── */
  header: {
    marginBottom: 10,
    paddingBottom: 8,
    borderBottomWidth: 1.5,
    borderBottomColor: BORDER_DARK,
  },
  name: {
    fontSize: 18,
    fontFamily: 'Helvetica-Bold',
    color: TEXT_PRIMARY,
    marginBottom: 3,
  },
  contactRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginBottom: 4,
  },
  contactItem: {
    fontSize: 7.5,
    color: TEXT_MUTED,
    marginRight: 5,
  },
  contactSep: {
    fontSize: 7.5,
    color: TEXT_MUTED,
    marginRight: 5,
  },
  contactLinkWrap: {
    marginRight: 5,
  },
  contactLink: {
    fontSize: 7.5,
    color: TEXT_SECONDARY,
    textDecoration: 'none',
  },
  roleTitle: {
    fontSize: 10,
    fontFamily: 'Helvetica-Bold',
    color: TEXT_SECONDARY,
    marginBottom: 4,
  },
  summary: {
    fontSize: 8.5,
    color: TEXT_SECONDARY,
    lineHeight: 1.45,
  },

  /* ─── Sections ─── */
  section: {
    marginTop: 10,
  },
  sectionTitle: {
    fontSize: 9.5,
    fontFamily: 'Helvetica-Bold',
    color: TEXT_PRIMARY,
    textTransform: 'uppercase',
    letterSpacing: 1.2,
    borderBottomWidth: 0.5,
    borderBottomColor: BORDER,
    paddingBottom: 2,
    marginBottom: 5,
  },

  /* ─── Skills (table layout) ─── */
  skillsBlock: {
    marginTop: 2,
  },
  skillCategoryRow: {
    flexDirection: 'row',
    marginBottom: 3,
  },
  skillCategoryLabel: {
    fontFamily: 'Helvetica-Bold',
    fontSize: 8,
    color: TEXT_PRIMARY,
    width: 150,
  },
  skillCategoryValues: {
    flex: 1,
    fontSize: 8,
    color: TEXT_SECONDARY,
    lineHeight: 1.4,
  },
  skillsInline: {
    fontSize: 8,
    color: TEXT_SECONDARY,
    lineHeight: 1.5,
  },

  /* ─── Experience ─── */
  expItem: {
    marginBottom: 7,
  },
  expHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  expCompany: {
    fontFamily: 'Helvetica-Bold',
    fontSize: 9,
    color: TEXT_PRIMARY,
  },
  expDates: {
    fontSize: 8,
    color: TEXT_MUTED,
    flexShrink: 0,
  },
  expRole: {
    fontFamily: 'Helvetica-Oblique',
    fontSize: 8.5,
    color: TEXT_SECONDARY,
    marginBottom: 2,
  },
  bullet: {
    flexDirection: 'row',
    marginLeft: 6,
    marginBottom: 1.5,
    paddingRight: 8,
  },
  bulletDot: {
    width: 8,
    fontSize: 8,
    color: TEXT_MUTED,
  },
  bulletText: {
    flex: 1,
    fontSize: 8,
    color: TEXT_SECONDARY,
    lineHeight: 1.4,
  },

  /* ─── Projects ─── */
  projectItem: {
    marginBottom: 5,
  },
  projectName: {
    fontFamily: 'Helvetica-Bold',
    fontSize: 8.5,
    color: TEXT_PRIMARY,
    marginBottom: 1,
  },

  /* ─── Education ─── */
  eduItem: {
    marginBottom: 3,
  },
  eduName: {
    fontFamily: 'Helvetica-Bold',
    fontSize: 8.5,
    color: TEXT_PRIMARY,
  },
  eduDetails: {
    fontSize: 8,
    color: TEXT_MUTED,
  },
});

export function CompactProDocument({ data, profile }: TemplateProps) {
  const contactInfo = data.contactInfo;
  const displayName =
    contactInfo?.fullName || profile?.full_name || data.targetRoleTitle;
  const phone = contactInfo?.phone || profile?.phone;
  const location = contactInfo?.location || profile?.location;
  const links = contactInfo?.links || profile?.links || [];
  const email = contactInfo?.email;

  // Build contact pieces as strings
  const contactPieces: string[] = [];
  if (location) contactPieces.push(location);
  if (email) contactPieces.push(email);
  if (phone) contactPieces.push(phone);

  return (
    <Document>
      <Page size="A4" style={s.page}>
        {/* ─── Header ─── */}
        <View style={s.header}>
          <Text style={s.name}>{displayName}</Text>

          {/* Contact info row */}
          {(contactPieces.length > 0 || links.length > 0) && (
            <View style={s.contactRow}>
              {contactPieces.map((piece, i) => (
                <View key={i} style={{ flexDirection: 'row' }}>
                  <Text style={s.contactItem}>{piece}</Text>
                  {(i < contactPieces.length - 1 || links.length > 0) && (
                    <Text style={s.contactSep}>|</Text>
                  )}
                </View>
              ))}
              {links.map((link, i) => (
                <View key={`l-${i}`} style={{ flexDirection: 'row' }}>
                  <View style={s.contactLinkWrap}>
                    <Link src={link.url} style={s.contactLink}>
                      {link.label}
                    </Link>
                  </View>
                  {i < links.length - 1 && (
                    <Text style={s.contactSep}>|</Text>
                  )}
                </View>
              ))}
            </View>
          )}

          {displayName !== data.targetRoleTitle && (
            <Text style={s.roleTitle}>{data.targetRoleTitle}</Text>
          )}

          <Text style={s.summary}>{data.summary}</Text>
        </View>

        {/* ─── Skills ─── */}
        {(data.skillCategories && data.skillCategories.length > 0) ? (
          <View style={s.section}>
            <Text style={s.sectionTitle}>Core Expertise</Text>
            <View style={s.skillsBlock}>
              {data.skillCategories.map((cat, i) => (
                <View key={i} style={s.skillCategoryRow}>
                  <Text style={s.skillCategoryLabel}>{cat.category}</Text>
                  <Text style={s.skillCategoryValues}>
                    {cat.skills.join('  /  ')}
                  </Text>
                </View>
              ))}
            </View>
          </View>
        ) : data.skills.length > 0 ? (
          <View style={s.section}>
            <Text style={s.sectionTitle}>Core Expertise</Text>
            <Text style={s.skillsInline}>
              {data.skills.join('  /  ')}
            </Text>
          </View>
        ) : null}

        {/* ─── Experience ─── */}
        {data.experience.length > 0 && (
          <View style={s.section}>
            <Text style={s.sectionTitle}>Experience</Text>
            {data.experience.map((exp, i) => (
              <View key={i} style={s.expItem}>
                <View style={s.expHeaderRow}>
                  <Text style={s.expCompany}>{exp.company}</Text>
                  <Text style={s.expDates}>{exp.dates}</Text>
                </View>
                <Text style={s.expRole}>{exp.title}</Text>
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
            <Text style={s.sectionTitle}>Projects</Text>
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
            <Text style={s.sectionTitle}>Education</Text>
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

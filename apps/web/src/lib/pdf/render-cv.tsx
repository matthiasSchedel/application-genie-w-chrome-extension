import React from 'react';
import {
  Document,
  Page,
  Text,
  View,
  StyleSheet,
  renderToBuffer,
} from '@react-pdf/renderer';
import type { TailoredCvOutput } from '@application-genie/shared';

const styles = StyleSheet.create({
  page: {
    padding: 36,
    fontSize: 10,
    fontFamily: 'Helvetica',
    lineHeight: 1.4,
  },
  header: {
    marginBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#333',
    paddingBottom: 8,
  },
  name: {
    fontSize: 18,
    fontFamily: 'Helvetica-Bold',
    marginBottom: 4,
  },
  summary: {
    fontSize: 10,
    color: '#444',
    marginTop: 4,
  },
  section: {
    marginTop: 10,
  },
  sectionTitle: {
    fontSize: 12,
    fontFamily: 'Helvetica-Bold',
    marginBottom: 4,
    color: '#222',
    borderBottomWidth: 0.5,
    borderBottomColor: '#999',
    paddingBottom: 2,
  },
  skillsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 4,
    marginTop: 2,
  },
  skill: {
    backgroundColor: '#f0f0f0',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 3,
    fontSize: 9,
  },
  experienceItem: {
    marginBottom: 8,
  },
  expHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 2,
  },
  expCompany: {
    fontFamily: 'Helvetica-Bold',
    fontSize: 10,
  },
  expTitle: {
    fontFamily: 'Helvetica-Oblique',
    fontSize: 10,
  },
  expDates: {
    fontSize: 9,
    color: '#555',
  },
  bullet: {
    flexDirection: 'row',
    marginLeft: 10,
    marginBottom: 1,
  },
  bulletDot: {
    width: 10,
    fontSize: 10,
  },
  bulletText: {
    flex: 1,
    fontSize: 9.5,
  },
  projectItem: {
    marginBottom: 6,
  },
  projectName: {
    fontFamily: 'Helvetica-Bold',
    fontSize: 10,
    marginBottom: 1,
  },
  educationItem: {
    marginBottom: 4,
  },
  eduName: {
    fontFamily: 'Helvetica-Bold',
    fontSize: 10,
  },
  eduDetails: {
    fontSize: 9.5,
    color: '#444',
  },
});

function TailoredCvDocument({ data }: { data: TailoredCvOutput }) {
  return (
    <Document>
      <Page size="A4" style={styles.page}>
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.name}>{data.targetRoleTitle}</Text>
          <Text style={styles.summary}>{data.summary}</Text>
        </View>

        {/* Skills */}
        {data.skills.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Skills</Text>
            <View style={styles.skillsRow}>
              {data.skills.map((skill, i) => (
                <Text key={i} style={styles.skill}>
                  {skill}
                </Text>
              ))}
            </View>
          </View>
        )}

        {/* Experience */}
        {data.experience.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Experience</Text>
            {data.experience.map((exp, i) => (
              <View key={i} style={styles.experienceItem}>
                <View style={styles.expHeader}>
                  <View>
                    <Text style={styles.expCompany}>{exp.company}</Text>
                    <Text style={styles.expTitle}>{exp.title}</Text>
                  </View>
                  <Text style={styles.expDates}>{exp.dates}</Text>
                </View>
                {exp.bullets.map((bullet, j) => (
                  <View key={j} style={styles.bullet}>
                    <Text style={styles.bulletDot}>•</Text>
                    <Text style={styles.bulletText}>{bullet}</Text>
                  </View>
                ))}
              </View>
            ))}
          </View>
        )}

        {/* Projects */}
        {data.projects.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Projects</Text>
            {data.projects.map((project, i) => (
              <View key={i} style={styles.projectItem}>
                <Text style={styles.projectName}>{project.name}</Text>
                {project.bullets.map((bullet, j) => (
                  <View key={j} style={styles.bullet}>
                    <Text style={styles.bulletDot}>•</Text>
                    <Text style={styles.bulletText}>{bullet}</Text>
                  </View>
                ))}
              </View>
            ))}
          </View>
        )}

        {/* Education */}
        {data.education.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Education</Text>
            {data.education.map((edu, i) => (
              <View key={i} style={styles.educationItem}>
                <Text style={styles.eduName}>{edu.name}</Text>
                <Text style={styles.eduDetails}>{edu.details}</Text>
              </View>
            ))}
          </View>
        )}
      </Page>
    </Document>
  );
}

/**
 * Renders a tailored CV to a PDF buffer.
 */
export async function renderCvPdf(
  data: TailoredCvOutput
): Promise<Buffer> {
  const buffer = await renderToBuffer(
    <TailoredCvDocument data={data} />
  );
  return Buffer.from(buffer);
}

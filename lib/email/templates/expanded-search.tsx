import {
  Html,
  Head,
  Body,
  Container,
  Section,
  Text,
  Button,
  Hr,
  Link,
} from '@react-email/components'

interface PaperItem {
  title: string
  arxivId: string
  pdfUrl: string
}

interface ExpandedSearchProps {
  category: string
  papers: PaperItem[]
  baseUrl: string
  unsubscribeUrl: string
  settingsUrl: string
}

export function ExpandedSearchTemplate({
  category,
  papers,
  baseUrl,
  unsubscribeUrl,
  settingsUrl,
}: ExpandedSearchProps) {
  return (
    <Html>
      <Head />
      <Body style={bodyStyle}>
        <Container style={containerStyle}>
          <Section style={headerSection}>
            <Text style={logoStyle}>PIP</Text>
            <Text style={titleStyle}>您关注领域的近期热门论文</Text>
          </Section>

          <Section style={contentSection}>
            <Text style={introStyle}>
              最近 3 天没有与您关键词精确匹配的新论文。以下是 {category} 领域近 7 天的热门论文，
              供您参考：
            </Text>

            {papers.map((paper, index) => (
              <Section key={index} style={paperItem}>
                <Text style={paperTitleStyle}>
                  {index + 1}. {paper.title}
                </Text>
                <Section>
                  <Button
                    style={ctaStyle}
                    href={`${baseUrl}/paper/${paper.arxivId}?utm_source=email&utm_medium=expanded_search`}
                  >
                    查看详情
                  </Button>
                  <Link href={paper.pdfUrl} style={pdfStyle}>
                    PDF
                  </Link>
                </Section>
              </Section>
            ))}
          </Section>

          <Hr style={hrStyle} />

          <Section style={footerSection}>
            <Text style={footerText}>
              <Link href={unsubscribeUrl} style={footerLink}>退订</Link>
              {' · '}
              <Link href={settingsUrl} style={footerLink}>管理偏好</Link>
            </Text>
          </Section>
        </Container>
      </Body>
    </Html>
  )
}

const bodyStyle = {
  backgroundColor: '#f6f9fc',
  fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", "PingFang SC", sans-serif',
}
const containerStyle = { margin: '0 auto', padding: '20px 0', maxWidth: '600px' }
const headerSection = {
  padding: '24px 32px',
  backgroundColor: '#7c3aed',
  borderRadius: '8px 8px 0 0',
  textAlign: 'center' as const,
}
const logoStyle = { fontSize: '20px', fontWeight: 'bold' as const, color: '#fff', margin: '0 0 8px' }
const titleStyle = { fontSize: '16px', color: '#ede9fe', margin: '0' }
const contentSection = { padding: '24px 32px', backgroundColor: '#fff' }
const introStyle = { fontSize: '14px', color: '#6b7280', lineHeight: '22px', margin: '0 0 16px' }
const paperItem = { margin: '0 0 16px' }
const paperTitleStyle = { fontSize: '14px', fontWeight: 'bold' as const, color: '#111827', margin: '0 0 8px' }
const ctaStyle = {
  backgroundColor: '#7c3aed',
  color: '#fff',
  padding: '6px 12px',
  borderRadius: '4px',
  fontSize: '12px',
  textDecoration: 'none',
  marginRight: '8px',
}
const pdfStyle = { color: '#7c3aed', fontSize: '12px', textDecoration: 'underline' }
const hrStyle = { borderColor: '#e5e7eb', margin: '0' }
const footerSection = {
  padding: '16px 32px',
  backgroundColor: '#fff',
  borderRadius: '0 0 8px 8px',
  textAlign: 'center' as const,
}
const footerText = { fontSize: '12px', color: '#9ca3af', margin: '0' }
const footerLink = { color: '#6b7280', textDecoration: 'underline' }

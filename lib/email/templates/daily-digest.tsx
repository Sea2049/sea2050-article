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

interface PaperDigest {
  title: string
  arxivId: string
  overview: string
  pdfUrl: string
}

interface DailyDigestProps {
  category: string
  papers: PaperDigest[]
  date: string
  baseUrl: string
  unsubscribeUrl: string
  settingsUrl: string
}

export function DailyDigestTemplate({
  category,
  papers,
  date,
  baseUrl,
  unsubscribeUrl,
  settingsUrl,
}: DailyDigestProps) {
  return (
    <Html>
      <Head />
      <Body style={bodyStyle}>
        <Container style={containerStyle}>
          <Section style={headerSection}>
            <Text style={logoStyle}>PIP</Text>
            <Text style={titleStyle}>
              {category} · {papers.length}篇新论文 · {date}
            </Text>
          </Section>

          {papers.map((paper, index) => (
            <Section key={index} style={paperSection}>
              <Text style={paperTitleStyle}>{paper.title}</Text>
              <Text style={overviewStyle}>{paper.overview}</Text>
              <Section style={buttonRow}>
                <Button
                  style={ctaButtonStyle}
                  href={`${baseUrl}/paper/${paper.arxivId}?utm_source=email&utm_medium=daily_digest&utm_campaign=pip`}
                >
                  查看论文详情
                </Button>
                <Link href={paper.pdfUrl} style={pdfLinkStyle}>
                  下载 PDF
                </Link>
              </Section>
              {index < papers.length - 1 && <Hr style={hrStyle} />}
            </Section>
          ))}

          <Hr style={hrStyle} />

          <Section style={footerSection}>
            <Text style={footerTextStyle}>
              <Link href={unsubscribeUrl} style={footerLinkStyle}>
                退订推送
              </Link>
              {' · '}
              <Link href={settingsUrl} style={footerLinkStyle}>
                管理偏好
              </Link>
              {' · '}
              <Link
                href={`${baseUrl}/register?utm_source=share&utm_medium=email&utm_campaign=referral`}
                style={footerLinkStyle}
              >
                分享给同事
              </Link>
            </Text>
            <Text style={disclaimerStyle}>
              AI 生成内容仅供参考，不构成学术评价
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

const containerStyle = {
  margin: '0 auto',
  padding: '20px 0',
  maxWidth: '600px',
}

const headerSection = {
  padding: '24px 32px',
  backgroundColor: '#2563eb',
  borderRadius: '8px 8px 0 0',
  textAlign: 'center' as const,
}

const logoStyle = {
  fontSize: '20px',
  fontWeight: 'bold' as const,
  color: '#ffffff',
  margin: '0 0 8px',
}

const titleStyle = {
  fontSize: '16px',
  color: '#dbeafe',
  margin: '0',
}

const paperSection = {
  padding: '24px 32px',
  backgroundColor: '#ffffff',
}

const paperTitleStyle = {
  fontSize: '16px',
  fontWeight: 'bold' as const,
  color: '#111827',
  lineHeight: '24px',
  margin: '0 0 12px',
}

const overviewStyle = {
  fontSize: '14px',
  color: '#374151',
  lineHeight: '22px',
  margin: '0 0 16px',
}

const buttonRow = {
  margin: '0',
}

const ctaButtonStyle = {
  backgroundColor: '#2563eb',
  color: '#ffffff',
  padding: '8px 16px',
  borderRadius: '6px',
  fontSize: '13px',
  fontWeight: 'bold' as const,
  textDecoration: 'none',
  marginRight: '12px',
}

const pdfLinkStyle = {
  color: '#2563eb',
  fontSize: '13px',
  textDecoration: 'underline',
}

const hrStyle = {
  borderColor: '#e5e7eb',
  margin: '0',
}

const footerSection = {
  padding: '24px 32px',
  backgroundColor: '#ffffff',
  borderRadius: '0 0 8px 8px',
  textAlign: 'center' as const,
}

const footerTextStyle = {
  fontSize: '12px',
  color: '#9ca3af',
  margin: '0 0 8px',
}

const footerLinkStyle = {
  color: '#6b7280',
  textDecoration: 'underline',
}

const disclaimerStyle = {
  fontSize: '11px',
  color: '#d1d5db',
  margin: '0',
}

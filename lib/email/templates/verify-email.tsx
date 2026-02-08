import {
  Html,
  Head,
  Body,
  Container,
  Section,
  Text,
  Button,
  Hr,
} from '@react-email/components'

interface VerifyEmailProps {
  verifyUrl: string
}

export function VerifyEmailTemplate({ verifyUrl }: VerifyEmailProps) {
  return (
    <Html>
      <Head />
      <Body style={bodyStyle}>
        <Container style={containerStyle}>
          <Section style={sectionStyle}>
            <Text style={headerStyle}>验证您的邮箱</Text>
            <Text style={textStyle}>
              感谢注册 PIP 论文智能获取与分析平台！请点击下方按钮验证您的邮箱地址。
            </Text>
            <Section style={buttonContainerStyle}>
              <Button style={buttonStyle} href={verifyUrl}>
                验证邮箱
              </Button>
            </Section>
            <Text style={mutedStyle}>
              验证链接 24 小时内有效。如果您没有注册 PIP 账号，请忽略此邮件。
            </Text>
            <Hr style={hrStyle} />
            <Text style={footerStyle}>
              如果按钮无法点击，请复制以下链接到浏览器打开：
            </Text>
            <Text style={linkStyle}>{verifyUrl}</Text>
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
  padding: '20px 0 48px',
  maxWidth: '560px',
}

const sectionStyle = {
  padding: '32px',
  backgroundColor: '#ffffff',
  borderRadius: '8px',
}

const headerStyle = {
  fontSize: '24px',
  fontWeight: 'bold' as const,
  textAlign: 'center' as const,
  margin: '0 0 24px',
}

const textStyle = {
  fontSize: '14px',
  lineHeight: '24px',
  color: '#374151',
}

const buttonContainerStyle = {
  textAlign: 'center' as const,
  margin: '24px 0',
}

const buttonStyle = {
  backgroundColor: '#2563eb',
  color: '#ffffff',
  padding: '12px 24px',
  borderRadius: '8px',
  fontSize: '14px',
  fontWeight: 'bold' as const,
  textDecoration: 'none',
}

const mutedStyle = {
  fontSize: '12px',
  color: '#9ca3af',
  lineHeight: '20px',
}

const hrStyle = {
  borderColor: '#e5e7eb',
  margin: '24px 0',
}

const footerStyle = {
  fontSize: '12px',
  color: '#9ca3af',
}

const linkStyle = {
  fontSize: '12px',
  color: '#2563eb',
  wordBreak: 'break-all' as const,
}

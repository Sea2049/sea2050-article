import { parseArxivResponse } from '@/lib/arxiv/parser'

const SAMPLE_ATOM_XML = `<?xml version="1.0" encoding="UTF-8"?>
<feed xmlns="http://www.w3.org/2005/Atom">
  <title type="html">ArXiv Query</title>
  <id>http://arxiv.org/api/query</id>
  <entry>
    <id>http://arxiv.org/abs/2401.12345v1</id>
    <title>Deep Reinforcement Learning for Robot Manipulation</title>
    <summary>This paper presents a novel approach to robot manipulation using deep reinforcement learning. We demonstrate that our method achieves state-of-the-art results on several benchmark tasks.</summary>
    <author><name>John Doe</name></author>
    <author><name>Jane Smith</name></author>
    <published>2024-01-15T00:00:00Z</published>
    <link href="http://arxiv.org/abs/2401.12345v1" rel="alternate" type="text/html"/>
    <link title="pdf" href="http://arxiv.org/pdf/2401.12345v1" rel="related" type="application/pdf"/>
    <category term="cs.RO" scheme="http://arxiv.org/schemas/atom"/>
    <category term="cs.AI" scheme="http://arxiv.org/schemas/atom"/>
  </entry>
</feed>`

const MULTI_ENTRY_XML = `<?xml version="1.0" encoding="UTF-8"?>
<feed xmlns="http://www.w3.org/2005/Atom">
  <title type="html">ArXiv Query</title>
  <entry>
    <id>http://arxiv.org/abs/2401.00001v1</id>
    <title>Paper One</title>
    <summary>Abstract one</summary>
    <author><name>Author A</name></author>
    <published>2024-01-01T00:00:00Z</published>
    <category term="cs.AI" scheme="http://arxiv.org/schemas/atom"/>
  </entry>
  <entry>
    <id>http://arxiv.org/abs/2401.00002v2</id>
    <title>Paper Two</title>
    <summary>Abstract two</summary>
    <author><name>Author B</name></author>
    <author><name>Author C</name></author>
    <published>2024-01-02T00:00:00Z</published>
    <category term="cs.LG" scheme="http://arxiv.org/schemas/atom"/>
  </entry>
</feed>`

const EMPTY_XML = `<?xml version="1.0" encoding="UTF-8"?>
<feed xmlns="http://www.w3.org/2005/Atom">
  <title type="html">ArXiv Query</title>
</feed>`

describe('parseArxivResponse', () => {
  it('应正确解析单篇论文', () => {
    const papers = parseArxivResponse(SAMPLE_ATOM_XML)
    expect(papers).toHaveLength(1)
    expect(papers[0].arxivId).toBe('2401.12345')
    expect(papers[0].title).toBe('Deep Reinforcement Learning for Robot Manipulation')
    expect(papers[0].authors).toEqual(['John Doe', 'Jane Smith'])
    expect(papers[0].pdfUrl).toContain('2401.12345')
    expect(papers[0].categories).toContain('cs.RO')
    expect(papers[0].categories).toContain('cs.AI')
  })

  it('应正确解析多篇论文', () => {
    const papers = parseArxivResponse(MULTI_ENTRY_XML)
    expect(papers).toHaveLength(2)
    expect(papers[0].arxivId).toBe('2401.00001')
    expect(papers[1].arxivId).toBe('2401.00002')
    expect(papers[1].authors).toEqual(['Author B', 'Author C'])
  })

  it('空结果应返回空数组', () => {
    const papers = parseArxivResponse(EMPTY_XML)
    expect(papers).toHaveLength(0)
  })

  it('应移除 arXiv ID 中的版本号', () => {
    const papers = parseArxivResponse(MULTI_ENTRY_XML)
    expect(papers[1].arxivId).toBe('2401.00002') // v2 被移除
  })
})

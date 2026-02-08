describe('推送去重逻辑', () => {
  function filterNewPapers(
    allPapers: Array<{ arxivId: string }>,
    pushedIds: Set<string>
  ): Array<{ arxivId: string }> {
    return allPapers.filter((p) => !pushedIds.has(p.arxivId))
  }

  it('应过滤已推送的论文', () => {
    const papers = [
      { arxivId: '2401.00001' },
      { arxivId: '2401.00002' },
      { arxivId: '2401.00003' },
    ]
    const pushed = new Set(['2401.00001', '2401.00003'])

    const newPapers = filterNewPapers(papers, pushed)
    expect(newPapers).toHaveLength(1)
    expect(newPapers[0].arxivId).toBe('2401.00002')
  })

  it('全部已推送时返回空数组', () => {
    const papers = [{ arxivId: '2401.00001' }, { arxivId: '2401.00002' }]
    const pushed = new Set(['2401.00001', '2401.00002'])

    const newPapers = filterNewPapers(papers, pushed)
    expect(newPapers).toHaveLength(0)
  })

  it('无已推送记录时返回全部', () => {
    const papers = [
      { arxivId: '2401.00001' },
      { arxivId: '2401.00002' },
    ]
    const pushed = new Set<string>()

    const newPapers = filterNewPapers(papers, pushed)
    expect(newPapers).toHaveLength(2)
  })
})

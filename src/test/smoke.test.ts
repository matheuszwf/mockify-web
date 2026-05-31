describe('test environment', () => {
  it('chrome mock is available', () => {
    expect(chrome.storage.local).toBeDefined()
  })

  it('chrome.storage.local.get resolves', async () => {
    const result = await chrome.storage.local.get('rules')
    expect(result).toBeDefined()
  })
})

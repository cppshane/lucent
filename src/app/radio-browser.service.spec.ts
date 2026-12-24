import { isSecureStream } from './radio-browser.service';

describe('Mobile radio playback', () => {
  it('allows HTTPS playback URLs', () => {
    expect(isSecureStream('https://radio.example:8000/live?channel=1')).toBeTrue();
  });
  it('rejects insecure or malformed station addresses', () => {
    for (const url of [null, '', 'http://radio.example', '//radio.example', 'https://', 'https://user:pass@host', 'file:///local']) {
      expect(isSecureStream(url)).toBeFalse();
    }
  });
});

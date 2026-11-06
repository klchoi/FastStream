export class AutoEnableUtils {
  /**
   * Parses the auto-enable URL entries from the options.
   * @param {string[]} urls - Entries: a URL prefix, ~regex, ! to exclude, - to exclude a domain.
   * @return {Object[]} Parsed entries, last entry first since later entries take precedence.
   */
  static parseEntries(urls) {
    const entries = [];
    urls.forEach((urlStr) => {
      if (urlStr.length === 0) {
        return;
      }

      const obj = {
        exclude_domain: false,
        negative: false,
        regex: false,
        match: null,
      };

      while (urlStr.length > 0) {
        if (urlStr[0] === '!') {
          obj.negative = true;
          urlStr = urlStr.substring(1);
        } else if (urlStr[0] === '~') {
          obj.regex = true;
          urlStr = urlStr.substring(1);
        } else if (urlStr[0] === '-') {
          obj.exclude_domain = true;
          urlStr = urlStr.substring(1);
        } else {
          break;
        }
      }

      if (obj.exclude_domain) {
        try {
          // Check if starts with http or https, add it if not
          if (!urlStr.startsWith('http')) {
            urlStr = 'http://' + urlStr;
          }

          obj.domain = new URL(urlStr).hostname;
        } catch (e) {
        }
      } else if (obj.regex) {
        try {
          obj.match = new RegExp(urlStr);
        } catch (e) {

        }
      } else {
        obj.match = urlStr;
      }

      if (obj.match) {
        entries.push(obj);
      }
    });

    return entries.reverse();
  }

  /**
   * Finds the entry that applies to a page.
   * @param {Object[]} entries - Entries from parseEntries.
   * @param {string} urlStr - The page URL.
   * @return {Object|undefined} The entry, or undefined if none applies.
   */
  static findMatch(entries, urlStr) {
    return entries.find((item) => {
      try {
        if (!item.regex) {
          return urlStr.substring(0, item.match.length) === item.match;
        } else if (item.exclude_domain) {
          return item.domain === new URL(urlStr).hostname;
        } else {
          return item.match.test(urlStr);
        }
      } catch (e) {

      }
      return false;
    });
  }

  /**
   * Whether FastStream turns on by itself on a page.
   * @param {Object[]} entries - Entries from parseEntries.
   * @param {string} urlStr - The page URL.
   * @return {boolean}
   */
  static isAutoEnabled(entries, urlStr) {
    const match = AutoEnableUtils.findMatch(entries, urlStr);
    return !!match && !match.negative;
  }

  /**
   * Whether a page is on one of the listed websites.
   * @param {string[]} sites - Entries from getSiteEntry.
   * @param {string} urlStr - The page URL.
   * @return {boolean}
   */
  static isSiteListed(sites, urlStr) {
    const siteEntry = AutoEnableUtils.getSiteEntry(urlStr);
    return !!siteEntry && Array.isArray(sites) && sites.includes(siteEntry);
  }

  /**
   * The entry that covers a whole website, e.g. https://example.com/.
   * @param {string} urlStr - A page URL on the website.
   * @return {string|null} The entry, or null if not an http(s) page.
   */
  static getSiteEntry(urlStr) {
    try {
      const url = new URL(urlStr);
      if (url.protocol !== 'http:' && url.protocol !== 'https:') {
        return null;
      }
      return url.origin + '/';
    } catch (e) {
      return null;
    }
  }
}

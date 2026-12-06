const fs = require('node:fs');

function parseAliases(filePath) {
  const source = fs.readFileSync(filePath, 'utf8');
  const aliases = {};
  let current = null;

  for (const [index, rawLine] of source.split(/\r?\n/).entries()) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;

    const header = line.match(/^\[([A-Za-z][A-Za-z0-9_-]*)\]$/);
    if (header) {
      const name = header[1];
      if (Object.hasOwn(aliases, name)) {
        throw new Error(`Duplicate alias "${name}" on line ${index + 1}`);
      }
      current = aliases[name] = { attributes: {}, parameters: {} };
      continue;
    }

    if (!current) throw new Error(`Setting outside an alias block on line ${index + 1}`);
    const splitAt = line.indexOf('=');
    if (splitAt < 1) throw new Error(`Expected key = value on line ${index + 1}`);

    const key = line.slice(0, splitAt).trim();
    const value = line.slice(splitAt + 1).trim();

    if (key.startsWith('attr.')) {
      const attrName = key.slice(5);
      if (!/^[A-Za-z_:][A-Za-z0-9:._-]*$/.test(attrName)) {
        throw new Error(`Invalid attribute name "${attrName}" on line ${index + 1}`);
      }
      current.attributes[attrName] = value;
    } else if (key.startsWith('param.')) {
      const paramName = key.slice(6);
      if (!/^[A-Za-z][A-Za-z0-9_-]*$/.test(paramName)) {
        throw new Error(`Invalid parameter name "${paramName}" on line ${index + 1}`);
      }
      current.parameters[paramName] = value;
    } else if (['tag', 'class', 'category'].includes(key)) {
      current[key] = value;
    } else {
      throw new Error(`Unknown setting "${key}" on line ${index + 1}`);
    }
  }

  for (const [name, definition] of Object.entries(aliases)) {
    if (!definition.tag) throw new Error(`Alias "${name}" is missing tag`);
    if (!/^[A-Za-z][A-Za-z0-9-]*$/.test(definition.tag)) {
      throw new Error(`Alias "${name}" has invalid HTML tag "${definition.tag}"`);
    }
    definition.class = definition.class || '';
    definition.category = definition.category || 'default';
    definition.attributes ||= {};
    definition.parameters ||= {};
  }
  return aliases;
}

module.exports = { parseAliases };

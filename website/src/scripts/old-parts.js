// The journal kept its address, but two of its parts have other names now: a link to an old one still ends there. public/moved.js knows the same two.
const now = { '#notes': '#entries', '#atlas': '#lenses' }[location.hash];
if (now) location.replace(now);

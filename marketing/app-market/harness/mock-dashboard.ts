// Mimics the Wix dashboard toast so save confirmations can appear in shots.
export const dashboard = {
  showToast({ message, type }: { message: string; type?: string }) {
    const el = document.createElement('div');
    el.className = `wix-toast ${type ?? ''}`;
    el.innerHTML = `<span class="dot"></span>${message}`;
    document.body.appendChild(el);
  },
};

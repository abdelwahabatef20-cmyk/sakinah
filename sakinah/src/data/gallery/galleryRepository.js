let cached = null;
export const localGalleryRepository = {
    getIndex() {
        if (!cached) {
            cached = fetch('/data/images/index.json').then((res) => {
                if (!res.ok)
                    throw new Error(`Failed to load image library (${res.status})`);
                return res.json();
            });
            cached.catch(() => {
                cached = null;
            });
        }
        return cached;
    },
};

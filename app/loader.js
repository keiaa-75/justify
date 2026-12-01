// a very small version of "include this file here"

// replaces every <div data-include="path/to/file.html"></div> inside root
// with the contents of that file. included files can include other files.
// paths always start from the project folder, where index.html is.
export async function loadIncludes(root = document) {
    const slots = Array.from(root.querySelectorAll("[data-include]"));

    await Promise.all(slots.map(async (slot) => {
        const path = slot.dataset.include;
        const response = await fetch(path);
        if (!response.ok) throw new Error(`Couldn't load ${path} (${response.status})`);

        // parse the text off-screen first, so nested includes are filled before it appears
        const holder = document.createElement("template");
        holder.innerHTML = await response.text();
        await loadIncludes(holder.content);

        slot.replaceWith(holder.content);
    }));
}

// returns a fresh copy of the element inside <template id="...">
export function cloneTemplate(id) {
    return document.getElementById(id).content.firstElementChild.cloneNode(true);
}

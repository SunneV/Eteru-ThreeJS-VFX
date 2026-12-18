# Inspecting effects and scenes

Press **N** to inspect the current scene or effect. Scenes with camera cuts open in **Shot map**. Step with the arrows, select a mark on the shot strip, or click the shot title to return to its start. The map follows playback. Changing shots keeps the current selection and any open timing form.

Read each row from **Source** through **Effect** to **Target**. The centre shows the active window in scene seconds. A world position gives XYZ coordinates. The camera row shows its eye, lens and aim. Effect rows span the selected cut, including effects that start earlier or continue into another shot. Linked targets can be outside the current time window.

**Focus** isolates the selection and its immediate neighbours. Search or choose an item from the index to focus it from the shot map. **All nodes** shows every scene actor in chronological order with its links, or the full wiring diagram for a composition.

Search by name, role, renderer or motion clip. The search accepts spaces in place of underscores. Up and Down step through matches. Escape clears a search or cancels an open timing form before closing the drawer. Selection keeps playback where it is. A green dot marks a node active at the playhead.

## Preview a cue

1. Select an effect with actor preview enabled or open a scene. Select a character, the main preview layer or **Camera & PostFX**.
2. Choose a cue to pause at a motion, shot, release or contact. For a sword attack, follow the blade from its base to the tip, then follow the contact to the opponent when present. Environment effects have no weapon connection.
3. Use the eye button to leave the timing controls on screen and view the 3D result. Press it again to restore the graph. The expand button switches to a full workspace.

## Modify a document

For editable scene actors and composition layers, **Seek** jumps to the start, **Mute** disables a node and **Solo** isolates it. **Timing** accepts start and end times in seconds. Apply updates the open document in memory. Keep the start before the end and both within the duration. Timings are stored as fractions of the duration. Changing an actor's visibility interval does not retime its individual motion clips.

Standalone presets expose their own controls. With extra layers, mute the main layer or remove a modifier. **Components** opens the preset in the effect library. Choose a variant by name to update its preview and breakdown. Use the separate play button to load the variant in 3D. Expand a part to inspect its parameters. **Solo** previews the selected part. For procedural effects these component previews are representative studies built from reusable blocks.

## Verification

Run `node --test tests/node-graph.test.mjs tests/library-graph.test.mjs tests/ui-pro.test.mjs tests/ui.test.mjs` from the project directory.

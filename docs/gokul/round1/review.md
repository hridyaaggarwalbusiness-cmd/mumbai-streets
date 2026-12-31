# First review

Fresh external-to-build judge, 3/10. The complete set is in this directory. Corrections below appear in round 2.

1. Southeast black patch. Reproduced on SwiftShader and checked the same frame on Mesa where it was absent. Reject invalid highlights before the bloom blur.
2. Black ground discs and streaks. The browser could discard RGB where the baked bounce alpha was zero. Bias the stored alpha above 0.5 and decode it explicitly. Reduce fog contrast.
3. Oversized paint stains. Lower variance and confine moisture to the lower plinth.
4. Beige stair cores. Separate blue cast-glass blocks from the clear cabinet and window glass.
5. Heavy rail and flat rings. Narrow the A Wing helix cross section, add raised petals and reduce and lower the tuition board.
6. Angular canopies and empty grass. Break up the alpha silhouette, extend palm fronds and fill low garden gaps with instanced grass.
7. Uniform products. Change pack shape and hanging angles, reduce bottle and cabinet opacity, outline the shop lettering.
8. Angular arch. Smooth vine samples, add red accents, crown trim and arc the title words.
9. Grid across the compass. Use the same metric paving UVs as the courtyard throughout the flower, lighten the rim and remove artificial score lines.
10. Mirror-like pavement and dark windows. Narrow the puddle mask, reduce head-on reflection, light selected upper curtains and add low warm transmission to glass blocks.

function scopeOf(f) {
    const c = f.primary.claim;
    if (f.cls === 'documented_unknown')
        return 'Unknown';
    if (f.cls === 'legendary')
        return 'Rumour';
    if (f.cls === 'misconception')
        return 'Mistaken';
    if (f.cls === 'no_evidence')
        return 'None';
    const has = (d) => c.dimensions.includes(d);
    if (has('location') && has('shape') && has('extent') && (f.cls === 'visited' || f.cls === 'reliable'))
        return 'Survey';
    if (f.cls === 'visited')
        return 'Contact';
    if (has('location') || has('direction') || has('distance'))
        return 'Position';
    return 'Awareness';
}
function supportOf(f) {
    const c = f.primary.claim;
    if (f.cls === 'no_evidence' || c.evidenceBasis === 'unknown')
        return 'None';
    if (f.status === 'reconstructed')
        return f.tier === 'probable' ? 'Probable' : 'Possible';
    if (f.status === 'possible' || f.status === 'lapsed' || c.evidenceType === 'speculative_illustration')
        return 'Possible';
    if (c.evidenceBasis === 'plausible_estimate')
        return 'Probable';
    if (f.status === 'inferred' || c.evidenceBasis === 'scholarly_generalization' || c.evidenceType === 'reasoned_inference')
        return 'Indirect';
    return 'Direct';
}
/** Source basis, not an accuracy metric. Keep confidence and verification visible separately. */
export function knowledgeProfile(f) {
    return f ? { scope: scopeOf(f), support: supportOf(f) } : { scope: 'None', support: 'None' };
}

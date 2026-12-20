export function gateDecision(expected, analysis, gate, check) {
    if (typeof expected !== 'string' || !/^[0-9a-f]{40}$/.test(expected)) {
        return 'unverified';
    }
    if (analysis?.revision !== expected) {
        return 'unverified';
    }
    if (typeof analysis.key !== 'string' || !analysis.key.trim()) {
        return 'unverified';
    }
    if (gate?.status === 'ERROR') {
        return 'failed';
    }
    if (gate?.status !== 'OK') {
        return 'unverified';
    }
    if (!Array.isArray(gate.conditions) || gate.conditions.length === 0) {
        return 'unverified';
    }
    if (gate.conditions.some(c => c?.status !== 'OK')) {
        return 'unverified';
    }
    if (check?.app?.id !== 12526 || check.head_sha !== expected) {
        return 'unverified';
    }
    if (check.status !== 'completed' || check.conclusion !== 'success') {
        return 'unverified';
    }

    return 'passed';
}
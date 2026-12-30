import * as core from '@actions/core';
import { DeleteOldCachesMode, parseDeleteOldCachesMode } from './delete-old-caches.js';

    const deleteOldCachesMode = parseDeleteOldCachesMode(core.getInput('delete-old-caches'));
    const token = core.getInput('token');

    // Get GitHub context from inputs (for post action)
    const repository = core.getInput('_github-repository') || process.env.GITHUB_REPOSITORY;
    const ref = core.getInput('_github-ref') || process.env.GITHUB_REF;
    const defaultBranch = core.getInput('_github-event-repository-default-branch') || 'main';

    core.saveState('delete-old-caches', deleteOldCachesMode);
    core.saveState('token', token);
    core.saveState('repository', repository);
    core.saveState('ref', ref);
    core.saveState('default-branch', defaultBranch);

    const deleteOldCachesState = core.getState('delete-old-caches');
    const token = core.getState('token');
    const repository = core.getState('repository');
    const ref = core.getState('ref');
    const defaultBranch = core.getState('default-branch');

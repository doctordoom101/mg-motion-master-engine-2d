"""Shared CLI helper: every tool accepts --project projects/<slug>; relative paths resolve inside it (default '.')."""
import argparse, os


def parser(desc):
    ap = argparse.ArgumentParser(description=desc)
    ap.add_argument('--project', default='.', help='project folder (default: current directory)')
    return ap


def P(args, *p):
    """Path inside the project (absolute paths pass through)."""
    if p and os.path.isabs(p[0]): return os.path.join(*p)
    return os.path.join(args.project, *p)

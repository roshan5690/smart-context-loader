// ─── TypeScript Fixtures ────────────────────────────────

export const TYPESCRIPT_SIMPLE = `
import { Request, Response } from 'express';
import { UserService } from './services/userService';
import { validateInput } from '../utils/validation';
import config from './config';
import * as path from 'path';

const logger = require('./utils/logger');
const { db } = require('../database/connection');

export async function getUser(req: Request, res: Response) {
  const userId = req.params.id;
  const user = await UserService.findById(userId);
  return res.json(user);
}
`;

export const TYPESCRIPT_COMPLEX = `
import React, { useState, useEffect, useCallback } from 'react';
import type { FC, ReactNode } from 'react';
import { useRouter } from 'next/router';
import axios from 'axios';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { formatDate } from '../../utils/dateFormatter';
import { ApiClient } from './api/client';
export { ApiClient } from './api/client';
export * from './types';

const DynamicComponent = React.lazy(() => import('./DynamicComponent'));

interface DashboardProps {
  children: ReactNode;
}

const Dashboard: FC<DashboardProps> = ({ children }) => {
  const [data, setData] = useState(null);
  const router = useRouter();

  useEffect(() => {
    const loadData = async () => {
      const result = await ApiClient.fetch('/dashboard');
      setData(result);
    };
    loadData();
  }, []);

  return <div>{children}</div>;
};

export default Dashboard;
`;

export const TYPESCRIPT_REEXPORTS = `
export { default as Button } from './Button';
export { default as Input } from './Input';
export { Modal, ModalHeader, ModalBody } from './Modal';
export * from './types';
export type { Theme } from './theme';
`;

export const TYPESCRIPT_DYNAMIC = `
import('./modules/analytics').then(module => {
  module.trackEvent('page_view');
});

const loadChart = () => import('./components/Chart');
const loadMap = async () => {
  const { MapComponent } = await import('./components/Map');
  return MapComponent;
};
`;

// ─── Python Fixtures ────────────────────────────────────

export const PYTHON_SIMPLE = `
import os
import sys
import json
from pathlib import Path
from datetime import datetime, timedelta
from typing import List, Optional, Dict

from .models import User, Session
from ..utils.validators import validate_email
from ...config import settings

import numpy as np
import pandas as pd
from flask import Flask, request, jsonify
`;

export const PYTHON_COMPLEX = `
import os
import sys
from collections import defaultdict
from dataclasses import dataclass, field
from typing import Any, Dict, List, Optional, Tuple, Union

# Relative imports
from . import utils
from .database import connection as db
from .models.user import User, UserProfile
from .models.post import Post
from ..auth.middleware import require_auth
from ..auth import jwt_handler
from ...shared.constants import MAX_RETRIES

# Third-party
import requests
from celery import Celery
from redis import Redis
import sqlalchemy as sa
from sqlalchemy.orm import Session

# Conditional imports
try:
    import uvloop
except ImportError:
    uvloop = None

@dataclass
class AppConfig:
    debug: bool = False
    host: str = "0.0.0.0"
    port: int = 8000

def create_app(config: Optional[AppConfig] = None) -> Any:
    pass
`;

export const PYTHON_RELATIVE = `
from . import sibling_module
from .sub_package import helper
from .. import parent_module
from ..sibling_package import another_helper
from ... import grandparent_module
`;

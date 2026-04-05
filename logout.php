<?php
require_once 'config.php';

clypex_apply_security_headers();
clypex_start_session();
session_destroy();
header('Location: login');
exit;

<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;

#[Fillable(['name', 'prompt', 'message_1', 'message_2', 'position'])]
class QuickReplyTopic extends Model {}

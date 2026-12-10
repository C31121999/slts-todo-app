<?php

namespace App\Http\Requests;

class UpdateTaskRequest extends StoreTaskRequest
{
    // Same rules as creation: an edit always submits the full title + description.
}

package com.parkease.common.messaging;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class NotificationEvent {
    private Integer recipientId;
    private String type;
    private String title;
    private String message;
    private String channel;
    private Integer relatedId;
    private String relatedType;
}

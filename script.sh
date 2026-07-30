#!/bin/bash


service_install()
{
    sudo cp ./quant.systemd.service /etc/systemd/system/quant.service
    sudo systemctl daemon-reload
    sudo systemctl enable quant.service
}

service_status()
{
    sudo systemctl status quant.service
}

service_log()
{
    sudo journalctl -u quant.service
}